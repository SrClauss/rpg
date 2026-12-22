use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine as _};
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::Path;
use std::sync::Arc;
use tokio::sync::RwLock;

type HmacSha256 = Hmac<Sha256>;

const SESSION_TTL_SECS: i64 = 7 * 24 * 3600; // 7 dias
const VERIFICATION_TTL_SECS: i64 = 24 * 3600; // 24 horas
const RESET_TTL_SECS: i64 = 3600; // 1 hora
const RESEND_COOLDOWN_SECS: i64 = 60; // 60 segundos entre reenvios

fn default_locale() -> String {
    "pt".to_string()
}

fn default_token_version() -> u64 {
    1
}

pub fn canonicalize_email(email: &str) -> String {
    let trimmed = email.trim().to_lowercase();
    let Some((local, domain)) = trimmed.split_once('@') else {
        return trimmed;
    };
    let domain_norm = if domain == "googlemail.com" { "gmail.com" } else { domain };
    let local_no_plus = local.split('+').next().unwrap_or(local);
    let local_norm = if domain_norm == "gmail.com" {
        local_no_plus.replace('.', "")
    } else {
        local_no_plus.to_string()
    };
    format!("{local_norm}@{domain_norm}")
}

pub fn is_disposable_domain(email: &str) -> bool {
    let lower = email.trim().to_lowercase();
    let Some((_, domain)) = lower.split_once('@') else {
        return false;
    };
    matches!(
        domain,
        "mailinator.com"
            | "tempmail.com"
            | "guerrillamail.com"
            | "10minutemail.com"
            | "yopmail.com"
            | "throwaway.email"
            | "trashmail.com"
            | "sharklasers.com"
            | "getnada.com"
    )
}

#[derive(Serialize, Deserialize, Clone, Debug)]
struct SessionClaims {
    uid: String,
    ver: u64,
    exp: i64,
    jti: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct User {
    pub id: String,
    pub email: String,
    #[serde(default)]
    pub canonical_email: String,
    pub name: String,
    pub password_hash: String,
    pub role: String, // "admin" | "host" | "player"
    pub plan: String, // "free" | "host_pro"
    #[serde(default)]
    pub email_verified: bool,
    #[serde(default)]
    pub verification_token: Option<String>,
    #[serde(default)]
    pub verification_token_expires_at: Option<i64>,
    #[serde(default)]
    pub last_verification_sent_at: Option<i64>,
    #[serde(default)]
    pub reset_token: Option<String>,
    #[serde(default)]
    pub reset_token_expires_at: Option<i64>,
    #[serde(default = "default_token_version")]
    pub token_version: u64,
    #[serde(default = "default_locale")]
    pub preferred_locale: String,
    #[serde(default)]
    pub suspended: bool,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct UserPublic {
    pub id: String,
    pub email: String,
    pub name: String,
    pub role: String,
    pub plan: String,
    pub email_verified: bool,
    pub preferred_locale: String,
    pub suspended: bool,
    pub created_at: String,
}

impl From<&User> for UserPublic {
    fn from(u: &User) -> Self {
        Self {
            id: u.id.clone(),
            email: u.email.clone(),
            name: u.name.clone(),
            role: u.role.clone(),
            plan: u.plan.clone(),
            email_verified: u.email_verified,
            preferred_locale: if u.preferred_locale.is_empty() {
                default_locale()
            } else {
                u.preferred_locale.clone()
            },
            suspended: u.suspended,
            created_at: u.created_at.clone(),
        }
    }
}

pub struct UserStore {
    data_dir: String,
    token_secret: Vec<u8>,
    // email (lowercase) -> User
    users_by_email: Arc<RwLock<HashMap<String, User>>>,
    // jti de tokens explicitamente revogados via logout
    revoked_jtis: Arc<RwLock<HashSet<String>>>,
}

impl UserStore {
    pub fn new(data_dir: &str) -> Self {
        let token_secret = Self::load_or_create_token_secret(data_dir);
        let store = Self {
            data_dir: data_dir.to_string(),
            token_secret,
            users_by_email: Arc::new(RwLock::new(HashMap::new())),
            revoked_jtis: Arc::new(RwLock::new(HashSet::new())),
        };
        store.load_from_disk();
        store.ensure_default_admin();
        store
    }

    fn load_or_create_token_secret(data_dir: &str) -> Vec<u8> {
        if let Ok(secret) = std::env::var("AUTH_TOKEN_SECRET") {
            let trimmed = secret.trim();
            if !trimmed.is_empty() {
                return trimmed.as_bytes().to_vec();
            }
        }
        let secret_path = format!("{}/.token_secret", data_dir);
        if let Ok(existing) = fs::read_to_string(&secret_path) {
            let trimmed = existing.trim();
            if !trimmed.is_empty() {
                return trimmed.as_bytes().to_vec();
            }
        }
        let generated = format!("{}{}", uuid::Uuid::new_v4(), uuid::Uuid::new_v4());
        let _ = fs::create_dir_all(data_dir);
        let _ = fs::write(&secret_path, &generated);
        generated.into_bytes()
    }

    fn issue_session_token(&self, user: &User) -> String {
        let now = chrono::Utc::now().timestamp();
        let claims = SessionClaims {
            uid: user.id.clone(),
            ver: user.token_version,
            exp: now + SESSION_TTL_SECS,
            jti: uuid::Uuid::new_v4().to_string(),
        };
        let payload_bytes = serde_json::to_vec(&claims).unwrap_or_default();
        let payload_b64 = URL_SAFE_NO_PAD.encode(payload_bytes);
        let mut mac = HmacSha256::new_from_slice(&self.token_secret)
            .expect("HMAC accepts keys of any length");
        mac.update(payload_b64.as_bytes());
        let sig_hex = hex::encode(mac.finalize().into_bytes());
        format!("{payload_b64}.{sig_hex}")
    }

    fn verify_session_token(&self, token: &str) -> Option<SessionClaims> {
        let (payload_b64, sig_hex) = token.split_once('.')?;
        let sig_bytes = hex::decode(sig_hex).ok()?;
        let mut mac = HmacSha256::new_from_slice(&self.token_secret).ok()?;
        mac.update(payload_b64.as_bytes());
        mac.verify_slice(&sig_bytes).ok()?;
        let payload_bytes = URL_SAFE_NO_PAD.decode(payload_b64).ok()?;
        let claims: SessionClaims = serde_json::from_slice(&payload_bytes).ok()?;
        if claims.exp < chrono::Utc::now().timestamp() {
            return None;
        }
        Some(claims)
    }

    fn load_from_disk(&self) {
        let path = Path::new(&self.data_dir);
        if !path.exists() {
            let _ = fs::create_dir_all(path);
            return;
        }

        if let Ok(entries) = fs::read_dir(path) {
            let mut map = HashMap::new();
            for entry in entries.flatten() {
                let p = entry.path();
                if p.extension().and_then(|s| s.to_str()) == Some("json") {
                    if let Ok(content) = fs::read_to_string(&p) {
                        if let Ok(user) = serde_json::from_str::<User>(&content) {
                            map.insert(user.email.to_lowercase(), user);
                        }
                    }
                }
            }
            if let Ok(mut lock) = self.users_by_email.try_write() {
                *lock = map;
            }
        }
    }

    fn ensure_default_admin(&self) {
        let admin_email = std::env::var("ADMIN_DEFAULT_EMAIL").unwrap_or_else(|_| "admin@rpg.local".to_string());
        let admin_pass = std::env::var("ADMIN_DEFAULT_PASSWORD").unwrap_or_else(|_| "admin123".to_string());

        let exists = {
            if let Ok(lock) = self.users_by_email.try_read() {
                lock.contains_key(&admin_email.to_lowercase())
            } else {
                false
            }
        };

        if !exists {
            let _ = self.create_user_internal(
                &admin_email,
                "Administrador Mestre",
                &admin_pass,
                "admin",
                "host_pro",
            );
            println!(">>> [AUTH] Usuário Admin padrão criado: {}", admin_email);
        }
    }

    pub fn hash_password(password: &str) -> Result<String, String> {
        let salt = SaltString::generate(&mut OsRng);
        let argon2 = Argon2::default();
        argon2
            .hash_password(password.as_bytes(), &salt)
            .map(|h| h.to_string())
            .map_err(|e| format!("Erro ao gerar hash de senha: {}", e))
    }

    pub fn verify_password(password: &str, password_hash: &str) -> bool {
        if let Ok(parsed_hash) = PasswordHash::new(password_hash) {
            Argon2::default()
                .verify_password(password.as_bytes(), &parsed_hash)
                .is_ok()
        } else {
            false
        }
    }

    async fn hash_password_async(password: String) -> Result<String, String> {
        tokio::task::spawn_blocking(move || Self::hash_password(&password))
            .await
            .map_err(|e| format!("Erro interno ao processar senha: {}", e))?
    }

    async fn verify_password_async(password: String, password_hash: String) -> bool {
        tokio::task::spawn_blocking(move || Self::verify_password(&password, &password_hash))
            .await
            .unwrap_or(false)
    }

    fn persist_user_sync(&self, user: &User) -> Result<(), String> {
        let file_path = format!("{}/{}.json", self.data_dir, user.id);
        let tmp_path = format!("{}/{}.json.tmp", self.data_dir, user.id);
        let _ = fs::create_dir_all(&self.data_dir);
        let json_str = serde_json::to_string_pretty(user).map_err(|e| e.to_string())?;
        fs::write(&tmp_path, json_str).map_err(|e| e.to_string())?;
        fs::rename(&tmp_path, &file_path).map_err(|e| e.to_string())
    }

    async fn persist_user_async(&self, user: &User) -> Result<(), String> {
        let file_path = format!("{}/{}.json", self.data_dir, user.id);
        let tmp_path = format!("{}/{}.json.tmp", self.data_dir, user.id);
        let _ = tokio::fs::create_dir_all(&self.data_dir).await;
        let json_str = serde_json::to_string_pretty(user).map_err(|e| e.to_string())?;
        tokio::fs::write(&tmp_path, json_str)
            .await
            .map_err(|e| e.to_string())?;
        tokio::fs::rename(&tmp_path, &file_path)
            .await
            .map_err(|e| e.to_string())?;

        // Espelha no Firestore (Cloud Run persistente) quando habilitado
        let fb = crate::firebase::FirebaseClient::global();
        if fb.config.is_firestore_enabled() {
            if let Ok(val) = serde_json::to_value(user) {
                if let Err(err) = fb.firestore_set_json("users", &user.id, &val).await {
                    eprintln!(">>> [AUTH:FIRESTORE] Falha ao sincronizar usuário {}: {err}", user.email);
                }
            }
        }
        Ok(())
    }

    /// Hidrata usuários salvos no Firestore para memória/disco no boot (essencial em Cloud Run).
    pub async fn hydrate_from_firestore(&self) {
        let fb = crate::firebase::FirebaseClient::global();
        if !fb.config.is_firestore_enabled() {
            return;
        }
        match fb.firestore_list_json("users").await {
            Ok(docs) => {
                let mut loaded = 0usize;
                let mut lock = self.users_by_email.write().await;
                for (_doc_id, val) in docs {
                    if let Ok(user) = serde_json::from_value::<User>(val) {
                        let email_key = user.email.trim().to_lowercase();
                        lock.insert(email_key, user);
                        loaded += 1;
                    }
                }
                println!(">>> [AUTH:FIRESTORE] {loaded} usuário(s) restaurado(s) do Firestore.");
            }
            Err(err) => {
                eprintln!(">>> [AUTH:FIRESTORE] Erro ao hidratar usuários: {err}");
            }
        }
    }

    fn create_user_internal(
        &self,
        email: &str,
        name: &str,
        password: &str,
        role: &str,
        plan: &str,
    ) -> Result<User, String> {
        let email_norm = email.trim().to_lowercase();
        let canonical = canonicalize_email(&email_norm);
        let pass_hash = Self::hash_password(password)?;
        let user = User {
            id: uuid::Uuid::new_v4().to_string(),
            email: email_norm.clone(),
            canonical_email: canonical,
            name: name.trim().to_string(),
            password_hash: pass_hash,
            role: role.to_string(),
            plan: plan.to_string(),
            email_verified: true,
            verification_token: None,
            verification_token_expires_at: None,
            last_verification_sent_at: None,
            reset_token: None,
            reset_token_expires_at: None,
            token_version: 1,
            preferred_locale: default_locale(),
            suspended: false,
            created_at: chrono::Utc::now().to_rfc3339(),
        };

        self.persist_user_sync(&user)?;

        if let Ok(mut lock) = self.users_by_email.try_write() {
            lock.insert(email_norm, user.clone());
        }

        Ok(user)
    }

    pub async fn register(
        &self,
        email: &str,
        name: &str,
        password: &str,
        preferred_locale: Option<&str>,
    ) -> Result<(UserPublic, String, String), String> {
        let email_norm = email.trim().to_lowercase();
        if email_norm.is_empty() || !email_norm.contains('@') {
            return Err("Endereço de email inválido.".to_string());
        }
        if is_disposable_domain(&email_norm) {
            return Err("Domínios de e-mail descartáveis não são permitidos.".to_string());
        }
        if name.trim().is_empty() {
            return Err("Informe um nome válido.".to_string());
        }
        if password.len() < 6 {
            return Err("A senha deve possuir pelo menos 6 caracteres.".to_string());
        }

        let canonical = canonicalize_email(&email_norm);

        // Checagem rápida antes de gastar CPU com Argon2
        {
            let lock = self.users_by_email.read().await;
            if Self::has_email_conflict(&lock, &email_norm, &canonical) {
                return Err("Já existe uma conta cadastrada com este email.".to_string());
            }
        }

        // Nunca aceita role privilegiada no registro público
        let final_role = "host";
        let plan = "free";
        let locale = match preferred_locale.unwrap_or("pt") {
            "en" => "en",
            "es" => "es",
            _ => "pt",
        };
        let verification_token = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().timestamp();

        let pass_hash = Self::hash_password_async(password.to_string()).await?;
        let user = User {
            id: uuid::Uuid::new_v4().to_string(),
            email: email_norm.clone(),
            canonical_email: canonical.clone(),
            name: name.trim().to_string(),
            password_hash: pass_hash,
            role: final_role.to_string(),
            plan: plan.to_string(),
            email_verified: false,
            verification_token: Some(verification_token.clone()),
            verification_token_expires_at: Some(now + VERIFICATION_TTL_SECS),
            last_verification_sent_at: Some(now),
            reset_token: None,
            reset_token_expires_at: None,
            token_version: 1,
            preferred_locale: locale.to_string(),
            suspended: false,
            created_at: chrono::Utc::now().to_rfc3339(),
        };

        // Re-checa atomicamente sob write lock para eliminar TOCTOU
        {
            let mut lock = self.users_by_email.write().await;
            if Self::has_email_conflict(&lock, &email_norm, &canonical) {
                return Err("Já existe uma conta cadastrada com este email.".to_string());
            }
            lock.insert(email_norm.clone(), user.clone());
        }

        if let Err(err) = self.persist_user_async(&user).await {
            let mut lock = self.users_by_email.write().await;
            lock.remove(&email_norm);
            return Err(format!("Erro ao salvar conta: {err}"));
        }

        let session_token = self.issue_session_token(&user);
        Ok((UserPublic::from(&user), session_token, verification_token))
    }

    fn has_email_conflict(
        lock: &HashMap<String, User>,
        email_norm: &str,
        canonical: &str,
    ) -> bool {
        lock.contains_key(email_norm)
            || lock.values().any(|u| {
                let existing_canon = if u.canonical_email.is_empty() {
                    canonicalize_email(&u.email)
                } else {
                    u.canonical_email.clone()
                };
                existing_canon == canonical
            })
    }

    pub async fn login(&self, email: &str, password: &str) -> Result<(UserPublic, String), String> {
        let email_norm = email.trim().to_lowercase();
        let user = {
            let lock = self.users_by_email.read().await;
            lock.get(&email_norm).cloned()
        };

        let Some(u) = user else {
            return Err("Credenciais inválidas.".to_string());
        };

        let valid = Self::verify_password_async(password.to_string(), u.password_hash.clone()).await;
        if !valid {
            return Err("Credenciais inválidas.".to_string());
        }

        if u.role == "admin" {
            return Err("Contas administrativas devem acessar exclusivamente pelo Portal do Administrador.".to_string());
        }
        if u.suspended {
            return Err("Esta conta está suspensa. Entre em contato com o suporte.".to_string());
        }

        let token = self.issue_session_token(&u);
        Ok((UserPublic::from(&u), token))
    }

    pub async fn login_admin(&self, email: &str, password: &str) -> Result<(UserPublic, String), String> {
        let email_norm = email.trim().to_lowercase();
        let user = {
            let lock = self.users_by_email.read().await;
            lock.get(&email_norm).cloned()
        };

        let Some(u) = user else {
            return Err("Credenciais administrativas inválidas.".to_string());
        };

        let valid = Self::verify_password_async(password.to_string(), u.password_hash.clone()).await;
        if !valid || u.role != "admin" {
            return Err("Credenciais administrativas inválidas.".to_string());
        }
        if u.suspended {
            return Err("Esta conta administrativa está suspensa.".to_string());
        }

        let token = self.issue_session_token(&u);
        Ok((UserPublic::from(&u), token))
    }

    pub async fn user_exists_by_email(&self, email: &str) -> bool {
        let email_norm = email.trim().to_lowercase();
        let lock = self.users_by_email.read().await;
        lock.contains_key(&email_norm)
    }

    /// Sincroniza um usuário já autenticado no Firebase Auth com o `UserStore` local.
    /// Retorna `(UserPublic, session_token, is_new_user)`.
    pub async fn sync_firebase_user(
        &self,
        email: &str,
        name: Option<&str>,
        email_verified: bool,
        preferred_locale: Option<&str>,
    ) -> Result<(UserPublic, String, bool), String> {
        let email_norm = email.trim().to_lowercase();
        if email_norm.is_empty() || !email_norm.contains('@') {
            return Err("Endereço de email inválido.".to_string());
        }

        // Caso 1: usuário já existe
        let existing_update = {
            let mut lock = self.users_by_email.write().await;
            if let Some(u) = lock.get_mut(&email_norm) {
                if u.role == "admin" {
                    return Err("Contas administrativas devem acessar exclusivamente pelo Portal do Administrador.".to_string());
                }
                if u.suspended {
                    return Err("Esta conta está suspensa. Entre em contato com o suporte.".to_string());
                }
                let mut changed = false;
                if email_verified && !u.email_verified {
                    u.email_verified = true;
                    u.verification_token = None;
                    u.verification_token_expires_at = None;
                    changed = true;
                }
                if let Some(n) = name {
                    let trimmed = n.trim();
                    if !trimmed.is_empty() && u.name.is_empty() {
                        u.name = trimmed.to_string();
                        changed = true;
                    }
                }
                Some((u.clone(), changed))
            } else {
                None
            }
        };

        if let Some((user, changed)) = existing_update {
            if changed {
                self.persist_user_async(&user).await?;
            }
            let session_token = self.issue_session_token(&user);
            return Ok((UserPublic::from(&user), session_token, false));
        }

        // Caso 2: novo usuário via Firebase Auth
        if is_disposable_domain(&email_norm) {
            return Err("Domínios de e-mail descartáveis não são permitidos.".to_string());
        }

        let canonical = canonicalize_email(&email_norm);
        let locale = match preferred_locale.unwrap_or("pt") {
            "en" => "en",
            "es" => "es",
            _ => "pt",
        };
        let final_name = name
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| {
                email_norm
                    .split('@')
                    .next()
                    .unwrap_or("Aventureiro")
                    .to_string()
            });

        // Gera hash aleatório (login deste usuário é gerenciado pelo Firebase Auth)
        let random_secret = format!("{}{}", uuid::Uuid::new_v4(), uuid::Uuid::new_v4());
        let pass_hash = Self::hash_password_async(random_secret).await?;

        let user = User {
            id: uuid::Uuid::new_v4().to_string(),
            email: email_norm.clone(),
            canonical_email: canonical.clone(),
            name: final_name,
            password_hash: pass_hash,
            role: "host".to_string(),
            plan: "free".to_string(),
            email_verified,
            verification_token: None,
            verification_token_expires_at: None,
            last_verification_sent_at: None,
            reset_token: None,
            reset_token_expires_at: None,
            token_version: 1,
            preferred_locale: locale.to_string(),
            suspended: false,
            created_at: chrono::Utc::now().to_rfc3339(),
        };

        {
            let mut lock = self.users_by_email.write().await;
            if Self::has_email_conflict(&lock, &email_norm, &canonical) {
                return Err("Já existe uma conta cadastrada com este email.".to_string());
            }
            lock.insert(email_norm.clone(), user.clone());
        }

        if let Err(err) = self.persist_user_async(&user).await {
            let mut lock = self.users_by_email.write().await;
            lock.remove(&email_norm);
            return Err(format!("Erro ao salvar conta: {err}"));
        }

        let session_token = self.issue_session_token(&user);
        Ok((UserPublic::from(&user), session_token, true))
    }

    pub async fn get_user_by_token(&self, token: &str) -> Option<UserPublic> {
        let claims = self.verify_session_token(token)?;
        {
            let revoked = self.revoked_jtis.read().await;
            if revoked.contains(&claims.jti) {
                return None;
            }
        }
        let users = self.users_by_email.read().await;
        for u in users.values() {
            if u.id == claims.uid {
                if u.suspended || u.token_version != claims.ver {
                    return None;
                }
                return Some(UserPublic::from(u));
            }
        }
        None
    }

    pub async fn logout(&self, token: &str) {
        if let Some(claims) = self.verify_session_token(token) {
            let mut revoked = self.revoked_jtis.write().await;
            revoked.insert(claims.jti);
        }
    }

    pub async fn list_users(&self) -> Vec<UserPublic> {
        let users = self.users_by_email.read().await;
        users.values().map(UserPublic::from).collect()
    }

    pub async fn get_user_by_id(&self, user_id: &str) -> Option<UserPublic> {
        let users = self.users_by_email.read().await;
        users
            .values()
            .find(|u| u.id == user_id)
            .map(UserPublic::from)
    }

    pub async fn verify_email(&self, verification_token: &str) -> Result<UserPublic, String> {
        let token_trimmed = verification_token.trim();
        if token_trimmed.is_empty() {
            return Err("Token de verificação inválido.".to_string());
        }
        let now = chrono::Utc::now().timestamp();
        let updated_user = {
            let mut users = self.users_by_email.write().await;
            let found = users
                .values_mut()
                .find(|u| u.verification_token.as_deref() == Some(token_trimmed));
            match found {
                Some(user) => {
                    if let Some(exp) = user.verification_token_expires_at {
                        if now > exp {
                            user.verification_token = None;
                            user.verification_token_expires_at = None;
                            let expired_snapshot = user.clone();
                            drop(users);
                            let _ = self.persist_user_async(&expired_snapshot).await;
                            return Err("Token de verificação expirado. Solicite um novo link.".to_string());
                        }
                    }
                    user.email_verified = true;
                    user.verification_token = None;
                    user.verification_token_expires_at = None;
                    user.clone()
                }
                None => return Err("Token de verificação inválido ou já utilizado.".to_string()),
            }
        };

        self.persist_user_async(&updated_user).await?;
        Ok(UserPublic::from(&updated_user))
    }

    /// Retorna `Ok((email, new_token, locale))` ou `Err((is_rate_limited, message))`.
    pub async fn regenerate_verification_token(
        &self,
        user_id: &str,
    ) -> Result<(String, String, String), (bool, String)> {
        let now = chrono::Utc::now().timestamp();
        let (updated_user, new_token) = {
            let mut users = self.users_by_email.write().await;
            let found = users.values_mut().find(|u| u.id == user_id);
            match found {
                Some(user) => {
                    if user.email_verified {
                        return Err((false, "E-mail já está verificado.".to_string()));
                    }
                    if let Some(last_sent) = user.last_verification_sent_at {
                        let elapsed = now - last_sent;
                        if elapsed >= 0 && elapsed < RESEND_COOLDOWN_SECS {
                            let remaining = RESEND_COOLDOWN_SECS - elapsed;
                            return Err((
                                true,
                                format!("Aguarde {remaining}s antes de reenviar o e-mail de verificação."),
                            ));
                        }
                    }
                    let new_token = uuid::Uuid::new_v4().to_string();
                    user.verification_token = Some(new_token.clone());
                    user.verification_token_expires_at = Some(now + VERIFICATION_TTL_SECS);
                    user.last_verification_sent_at = Some(now);
                    (user.clone(), new_token)
                }
                None => return Err((false, "Usuário não encontrado.".to_string())),
            }
        };

        self.persist_user_async(&updated_user)
            .await
            .map_err(|e| (false, e))?;
        Ok((
            updated_user.email.clone(),
            new_token,
            updated_user.preferred_locale.clone(),
        ))
    }

    pub async fn create_reset_token(
        &self,
        email: &str,
    ) -> Result<Option<(String, String, String)>, String> {
        let email_norm = email.trim().to_lowercase();
        let now = chrono::Utc::now().timestamp();
        let updated = {
            let mut users = self.users_by_email.write().await;
            if let Some(user) = users.get_mut(&email_norm) {
                let token = uuid::Uuid::new_v4().to_string();
                user.reset_token = Some(token.clone());
                user.reset_token_expires_at = Some(now + RESET_TTL_SECS);
                Some((user.clone(), token))
            } else {
                None
            }
        };

        if let Some((user_snapshot, token)) = updated {
            self.persist_user_async(&user_snapshot).await?;
            Ok(Some((
                user_snapshot.email,
                token,
                user_snapshot.preferred_locale,
            )))
        } else {
            Ok(None)
        }
    }

    pub async fn reset_password(&self, reset_token: &str, new_password: &str) -> Result<(), String> {
        let token_trimmed = reset_token.trim();
        if token_trimmed.is_empty() {
            return Err("Token de redefinição inválido.".to_string());
        }
        if new_password.len() < 6 {
            return Err("A senha deve possuir pelo menos 6 caracteres.".to_string());
        }

        // Valida existência e expiração antes de gastar CPU com Argon2
        let now = chrono::Utc::now().timestamp();
        {
            let users = self.users_by_email.read().await;
            let found = users
                .values()
                .find(|u| u.reset_token.as_deref() == Some(token_trimmed));
            match found {
                Some(user) => {
                    if let Some(exp) = user.reset_token_expires_at {
                        if now > exp {
                            return Err("Token de redefinição expirado. Solicite um novo link.".to_string());
                        }
                    }
                }
                None => return Err("Token de redefinição inválido ou expirado.".to_string()),
            }
        }

        let new_hash = Self::hash_password_async(new_password.to_string()).await?;

        let updated_user = {
            let mut users = self.users_by_email.write().await;
            let found = users
                .values_mut()
                .find(|u| u.reset_token.as_deref() == Some(token_trimmed));
            match found {
                Some(user) => {
                    if let Some(exp) = user.reset_token_expires_at {
                        if now > exp {
                            user.reset_token = None;
                            user.reset_token_expires_at = None;
                            let snap = user.clone();
                            drop(users);
                            let _ = self.persist_user_async(&snap).await;
                            return Err("Token de redefinição expirado. Solicite um novo link.".to_string());
                        }
                    }
                    user.password_hash = new_hash;
                    user.reset_token = None;
                    user.reset_token_expires_at = None;
                    // Invalida todas as sessões anteriores imediatamente
                    user.token_version = user.token_version.saturating_add(1);
                    user.clone()
                }
                None => return Err("Token de redefinição inválido ou expirado.".to_string()),
            }
        };

        self.persist_user_async(&updated_user).await?;
        Ok(())
    }

    pub async fn update_profile(
        &self,
        user_id: &str,
        name: Option<&str>,
        preferred_locale: Option<&str>,
    ) -> Result<UserPublic, String> {
        let updated_user = {
            let mut users = self.users_by_email.write().await;
            let found = users.values_mut().find(|u| u.id == user_id);
            match found {
                Some(user) => {
                    if let Some(n) = name {
                        let trimmed = n.trim();
                        if !trimmed.is_empty() {
                            user.name = trimmed.to_string();
                        }
                    }
                    if let Some(loc) = preferred_locale {
                        user.preferred_locale = match loc {
                            "en" => "en".to_string(),
                            "es" => "es".to_string(),
                            _ => "pt".to_string(),
                        };
                    }
                    user.clone()
                }
                None => return Err("Usuário não encontrado.".to_string()),
            }
        };

        self.persist_user_async(&updated_user).await?;
        Ok(UserPublic::from(&updated_user))
    }

    pub async fn admin_update_user(
        &self,
        user_id: &str,
        plan: Option<&str>,
        suspended: Option<bool>,
    ) -> Result<UserPublic, String> {
        let updated_user = {
            let mut users = self.users_by_email.write().await;

            if suspended == Some(true) {
                let is_target_admin = users
                    .values()
                    .find(|u| u.id == user_id)
                    .map(|u| u.role == "admin")
                    .unwrap_or(false);
                if is_target_admin {
                    let active_admins = users
                        .values()
                        .filter(|u| u.role == "admin" && !u.suspended)
                        .count();
                    if active_admins <= 1 {
                        return Err("Não é permitido suspender o último administrador ativo.".to_string());
                    }
                }
            }

            let found = users.values_mut().find(|u| u.id == user_id);
            match found {
                Some(user) => {
                    if let Some(p) = plan {
                        let trimmed = p.trim();
                        if !trimmed.is_empty() {
                            user.plan = trimmed.to_string();
                        }
                    }
                    if let Some(s) = suspended {
                        user.suspended = s;
                        if s {
                            user.token_version = user.token_version.saturating_add(1);
                        }
                    }
                    user.clone()
                }
                None => return Err("Usuário não encontrado.".to_string()),
            }
        };

        self.persist_user_async(&updated_user).await?;
        Ok(UserPublic::from(&updated_user))
    }

    pub async fn admin_delete_user(
        &self,
        user_id: &str,
        acting_admin_id: &str,
    ) -> Result<UserPublic, String> {
        if user_id == acting_admin_id {
            return Err("Não é permitido excluir a própria conta administrativa.".to_string());
        }

        let removed = {
            let mut users = self.users_by_email.write().await;
            let target_key = users
                .iter()
                .find(|(_, u)| u.id == user_id)
                .map(|(k, _)| k.clone());

            let Some(key) = target_key else {
                return Err("Usuário não encontrado.".to_string());
            };

            if let Some(target) = users.get(&key) {
                if target.role == "admin" {
                    let admin_count = users.values().filter(|u| u.role == "admin").count();
                    if admin_count <= 1 {
                        return Err("Não é permitido excluir o último administrador do sistema.".to_string());
                    }
                }
            }

            users.remove(&key).unwrap()
        };

        // Remove arquivo {user_id}.json do disco
        let file_path = format!("{}/{}.json", self.data_dir, removed.id);
        if Path::new(&file_path).exists() {
            tokio::fs::remove_file(&file_path)
                .await
                .map_err(|e| format!("Erro ao remover arquivo do usuário: {}", e))?;
        }

        let fb = crate::firebase::FirebaseClient::global();
        if fb.config.is_firestore_enabled() {
            if let Err(err) = fb.firestore_delete("users", &removed.id).await {
                eprintln!(">>> [AUTH:FIRESTORE] Falha ao remover usuário {} do Firestore: {err}", removed.id);
            }
        }

        Ok(UserPublic::from(&removed))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_canonicalize_email_gmail_and_plus_tags() {
        assert_eq!(canonicalize_email("J.Doe+rpg@gmail.com"), "jdoe@gmail.com");
        assert_eq!(canonicalize_email("jdoe+test@googlemail.com"), "jdoe@gmail.com");
        assert_eq!(canonicalize_email("Player.One+tag@outlook.com"), "player.one@outlook.com");
    }

    #[test]
    fn test_disposable_domain_detection() {
        assert!(is_disposable_domain("bot@mailinator.com"));
        assert!(is_disposable_domain("fake@tempmail.com"));
        assert!(!is_disposable_domain("hero@loreia.fun"));
    }

    #[tokio::test]
    async fn test_register_verify_and_canonical_duplicate_block() {
        let dir = format!("/tmp/rpg_user_store_test_{}", uuid::Uuid::new_v4());
        let store = UserStore::new(&dir);

        let (user, _sess, vtok) = store
            .register("hero.one@gmail.com", "Hero", "secret123", Some("en"))
            .await
            .unwrap();
        assert_eq!(user.role, "host");
        assert_eq!(user.plan, "free");
        assert!(!user.email_verified);
        assert_eq!(user.preferred_locale, "en");

        // Canonical duplicate must be rejected
        let dup = store
            .register("heroone+alt@gmail.com", "Hero Alt", "secret123", Some("pt"))
            .await;
        assert!(dup.is_err());

        // Verify email
        let verified = store.verify_email(&vtok).await.unwrap();
        assert!(verified.email_verified);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_session_survives_store_restart_and_logout_revokes() {
        let dir = format!("/tmp/rpg_user_store_restart_{}", uuid::Uuid::new_v4());
        let store1 = UserStore::new(&dir);

        let (user, sess, _vtok) = store1
            .register("survivor@example.com", "Survivor", "secret123", Some("pt"))
            .await
            .unwrap();
        assert!(store1.get_user_by_token(&sess).await.is_some());

        // Simula restart do servidor recarregando UserStore do mesmo diretório
        let store2 = UserStore::new(&dir);
        let restored = store2.get_user_by_token(&sess).await;
        assert!(restored.is_some(), "Sessão assinada deve sobreviver a restart");
        assert_eq!(restored.unwrap().id, user.id);

        // Logout deve revogar o token
        store2.logout(&sess).await;
        assert!(store2.get_user_by_token(&sess).await.is_none());

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_resend_cooldown_and_reset_password_revokes_sessions() {
        let dir = format!("/tmp/rpg_user_store_cooldown_{}", uuid::Uuid::new_v4());
        let store = UserStore::new(&dir);

        let (user, sess, _vtok) = store
            .register("cool@example.com", "Cool", "secret123", Some("pt"))
            .await
            .unwrap();

        // Reenvio imediato logo após cadastro deve ser bloqueado pelo cooldown de 60s
        let immediate = store.regenerate_verification_token(&user.id).await;
        assert!(matches!(immediate, Err((true, _))));

        // Reset de senha deve invalidar a sessão ativa anterior
        let (_email, rtok, _loc) = store
            .create_reset_token("cool@example.com")
            .await
            .unwrap()
            .unwrap();
        store.reset_password(&rtok, "newsecret123").await.unwrap();
        assert!(
            store.get_user_by_token(&sess).await.is_none(),
            "Reset de senha deve invalidar tokens antigos via token_version"
        );

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_admin_suspend_blocks_login_and_invalidates_tokens() {
        let dir = format!("/tmp/rpg_user_store_suspend_{}", uuid::Uuid::new_v4());
        let store = UserStore::new(&dir);

        let (user, sess, _vtok) = store
            .register("player@example.com", "Player", "secret123", Some("pt"))
            .await
            .unwrap();
        assert!(!user.suspended);
        assert!(store.get_user_by_token(&sess).await.is_some());

        // Suspend and change plan
        let updated = store
            .admin_update_user(&user.id, Some("host_pro"), Some(true))
            .await
            .unwrap();
        assert!(updated.suspended);
        assert_eq!(updated.plan, "host_pro");

        // Active token must be invalidated
        assert!(store.get_user_by_token(&sess).await.is_none());

        // Login must be blocked
        let login_res = store.login("player@example.com", "secret123").await;
        assert!(login_res.is_err());

        // Unsuspend allows login again
        store
            .admin_update_user(&user.id, None, Some(false))
            .await
            .unwrap();
        assert!(store.login("player@example.com", "secret123").await.is_ok());

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_admin_delete_user_and_self_last_admin_protections() {
        let dir = format!("/tmp/rpg_user_store_delete_{}", uuid::Uuid::new_v4());
        let store = UserStore::new(&dir);

        let users = store.list_users().await;
        let admin = users.iter().find(|u| u.role == "admin").unwrap().clone();

        // Cannot delete self
        let self_del = store.admin_delete_user(&admin.id, &admin.id).await;
        assert!(self_del.is_err());

        // Cannot delete last admin even if acting_admin_id differs
        let last_admin_del = store.admin_delete_user(&admin.id, "other-admin-id").await;
        assert!(last_admin_del.is_err());

        // Register a normal user and delete them
        let (user, sess, _) = store
            .register("victim@example.com", "Victim", "secret123", None)
            .await
            .unwrap();
        let json_path = format!("{}/{}.json", dir, user.id);
        assert!(Path::new(&json_path).exists());

        let deleted = store.admin_delete_user(&user.id, &admin.id).await.unwrap();
        assert_eq!(deleted.id, user.id);
        assert!(!Path::new(&json_path).exists());
        assert!(store.get_user_by_token(&sess).await.is_none());
        assert!(!store.list_users().await.iter().any(|u| u.id == user.id));

        let _ = std::fs::remove_dir_all(&dir);
    }
}
