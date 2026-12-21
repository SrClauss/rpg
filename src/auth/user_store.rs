use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;
use std::sync::Arc;
use tokio::sync::RwLock;

fn default_locale() -> String {
    "pt".to_string()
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
    pub reset_token: Option<String>,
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
    // email (lowercase) -> User
    users_by_email: Arc<RwLock<HashMap<String, User>>>,
    // token -> user_id
    active_tokens: Arc<RwLock<HashMap<String, String>>>,
}

impl UserStore {
    pub fn new(data_dir: &str) -> Self {
        let store = Self {
            data_dir: data_dir.to_string(),
            users_by_email: Arc::new(RwLock::new(HashMap::new())),
            active_tokens: Arc::new(RwLock::new(HashMap::new())),
        };
        store.load_from_disk();
        store.ensure_default_admin();
        store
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

    fn persist_user(&self, user: &User) -> Result<(), String> {
        let file_path = format!("{}/{}.json", self.data_dir, user.id);
        let _ = fs::create_dir_all(&self.data_dir);
        let json_str = serde_json::to_string_pretty(user).map_err(|e| e.to_string())?;
        fs::write(&file_path, json_str).map_err(|e| e.to_string())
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
            reset_token: None,
            preferred_locale: default_locale(),
            suspended: false,
            created_at: chrono::Utc::now().to_rfc3339(),
        };

        self.persist_user(&user)?;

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
        if password.len() < 4 {
            return Err("A senha deve possuir pelo menos 4 caracteres.".to_string());
        }

        let canonical = canonicalize_email(&email_norm);

        {
            let lock = self.users_by_email.read().await;
            if lock.contains_key(&email_norm)
                || lock.values().any(|u| {
                    let existing_canon = if u.canonical_email.is_empty() {
                        canonicalize_email(&u.email)
                    } else {
                        u.canonical_email.clone()
                    };
                    existing_canon == canonical
                })
            {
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

        let pass_hash = Self::hash_password(password)?;
        let user = User {
            id: uuid::Uuid::new_v4().to_string(),
            email: email_norm.clone(),
            canonical_email: canonical,
            name: name.trim().to_string(),
            password_hash: pass_hash,
            role: final_role.to_string(),
            plan: plan.to_string(),
            email_verified: false,
            verification_token: Some(verification_token.clone()),
            reset_token: None,
            preferred_locale: locale.to_string(),
            suspended: false,
            created_at: chrono::Utc::now().to_rfc3339(),
        };

        self.persist_user(&user)?;

        {
            let mut lock = self.users_by_email.write().await;
            lock.insert(email_norm, user.clone());
        }

        let session_token = uuid::Uuid::new_v4().to_string();
        {
            let mut tokens = self.active_tokens.write().await;
            tokens.insert(session_token.clone(), user.id.clone());
        }

        Ok((UserPublic::from(&user), session_token, verification_token))
    }

    pub async fn login(&self, email: &str, password: &str) -> Result<(UserPublic, String), String> {
        let email_norm = email.trim().to_lowercase();
        let user = {
            let lock = self.users_by_email.read().await;
            lock.get(&email_norm).cloned()
        };

        match user {
            Some(u) => {
                if u.role == "admin" {
                    return Err("Contas administrativas devem acessar exclusivamente pelo Portal do Administrador.".to_string());
                }
                if u.suspended {
                    return Err("Esta conta está suspensa. Entre em contato com o suporte.".to_string());
                }
                if Self::verify_password(password, &u.password_hash) {
                    let token = uuid::Uuid::new_v4().to_string();
                    let mut tokens = self.active_tokens.write().await;
                    tokens.insert(token.clone(), u.id.clone());
                    Ok((UserPublic::from(&u), token))
                } else {
                    Err("Credenciais inválidas: senha incorreta.".to_string())
                }
            }
            None => Err("Nenhuma conta de Host ou Jogador encontrada com o email informado.".to_string()),
        }
    }

    pub async fn login_admin(&self, email: &str, password: &str) -> Result<(UserPublic, String), String> {
        let email_norm = email.trim().to_lowercase();
        let user = {
            let lock = self.users_by_email.read().await;
            lock.get(&email_norm).cloned()
        };

        match user {
            Some(u) => {
                if u.role != "admin" {
                    return Err("Acesso negado: esta credencial não possui privilégios de Administrador.".to_string());
                }
                if u.suspended {
                    return Err("Esta conta administrativa está suspensa.".to_string());
                }
                if Self::verify_password(password, &u.password_hash) {
                    let token = uuid::Uuid::new_v4().to_string();
                    let mut tokens = self.active_tokens.write().await;
                    tokens.insert(token.clone(), u.id.clone());
                    Ok((UserPublic::from(&u), token))
                } else {
                    Err("Credenciais administrativas inválidas: senha incorreta.".to_string())
                }
            }
            None => Err("Nenhuma conta administrativa encontrada com este email.".to_string()),
        }
    }

    pub async fn get_user_by_token(&self, token: &str) -> Option<UserPublic> {
        let tokens = self.active_tokens.read().await;
        if let Some(user_id) = tokens.get(token) {
            let users = self.users_by_email.read().await;
            for u in users.values() {
                if &u.id == user_id {
                    if u.suspended {
                        return None;
                    }
                    return Some(UserPublic::from(u));
                }
            }
        }
        None
    }

    pub async fn logout(&self, token: &str) {
        let mut tokens = self.active_tokens.write().await;
        tokens.remove(token);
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
        let mut users = self.users_by_email.write().await;
        let found = users
            .values_mut()
            .find(|u| u.verification_token.as_deref() == Some(token_trimmed));
        match found {
            Some(user) => {
                user.email_verified = true;
                user.verification_token = None;
                self.persist_user(user)?;
                Ok(UserPublic::from(&*user))
            }
            None => Err("Token de verificação inválido ou já utilizado.".to_string()),
        }
    }

    pub async fn regenerate_verification_token(
        &self,
        user_id: &str,
    ) -> Result<(String, String, String), String> {
        let mut users = self.users_by_email.write().await;
        let found = users.values_mut().find(|u| u.id == user_id);
        match found {
            Some(user) => {
                if user.email_verified {
                    return Err("E-mail já está verificado.".to_string());
                }
                let new_token = uuid::Uuid::new_v4().to_string();
                user.verification_token = Some(new_token.clone());
                self.persist_user(user)?;
                Ok((user.email.clone(), new_token, user.preferred_locale.clone()))
            }
            None => Err("Usuário não encontrado.".to_string()),
        }
    }

    pub async fn create_reset_token(
        &self,
        email: &str,
    ) -> Result<Option<(String, String, String)>, String> {
        let email_norm = email.trim().to_lowercase();
        let mut users = self.users_by_email.write().await;
        if let Some(user) = users.get_mut(&email_norm) {
            let token = uuid::Uuid::new_v4().to_string();
            user.reset_token = Some(token.clone());
            self.persist_user(user)?;
            Ok(Some((user.email.clone(), token, user.preferred_locale.clone())))
        } else {
            Ok(None)
        }
    }

    pub async fn reset_password(&self, reset_token: &str, new_password: &str) -> Result<(), String> {
        let token_trimmed = reset_token.trim();
        if token_trimmed.is_empty() {
            return Err("Token de redefinição inválido.".to_string());
        }
        if new_password.len() < 4 {
            return Err("A senha deve possuir pelo menos 4 caracteres.".to_string());
        }
        let mut users = self.users_by_email.write().await;
        let found = users
            .values_mut()
            .find(|u| u.reset_token.as_deref() == Some(token_trimmed));
        match found {
            Some(user) => {
                user.password_hash = Self::hash_password(new_password)?;
                user.reset_token = None;
                self.persist_user(user)?;
                Ok(())
            }
            None => Err("Token de redefinição inválido ou expirado.".to_string()),
        }
    }

    pub async fn update_profile(
        &self,
        user_id: &str,
        name: Option<&str>,
        preferred_locale: Option<&str>,
    ) -> Result<UserPublic, String> {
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
                self.persist_user(user)?;
                Ok(UserPublic::from(&*user))
            }
            None => Err("Usuário não encontrado.".to_string()),
        }
    }

    pub async fn admin_update_user(
        &self,
        user_id: &str,
        plan: Option<&str>,
        suspended: Option<bool>,
    ) -> Result<UserPublic, String> {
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
                }
                self.persist_user(user)?;
                let public = UserPublic::from(&*user);
                drop(users);

                if suspended == Some(true) {
                    let mut tokens = self.active_tokens.write().await;
                    tokens.retain(|_, uid| uid != user_id);
                }

                Ok(public)
            }
            None => Err("Usuário não encontrado.".to_string()),
        }
    }

    pub async fn admin_delete_user(
        &self,
        user_id: &str,
        acting_admin_id: &str,
    ) -> Result<UserPublic, String> {
        if user_id == acting_admin_id {
            return Err("Não é permitido excluir a própria conta administrativa.".to_string());
        }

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

        let removed = users.remove(&key).unwrap();
        drop(users);

        // Remove arquivo {user_id}.json do disco
        let file_path = format!("{}/{}.json", self.data_dir, removed.id);
        if Path::new(&file_path).exists() {
            fs::remove_file(&file_path)
                .map_err(|e| format!("Erro ao remover arquivo do usuário: {}", e))?;
        }

        // Invalida todos os tokens ativos desse usuário
        let mut tokens = self.active_tokens.write().await;
        tokens.retain(|_, uid| uid != &removed.id);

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
