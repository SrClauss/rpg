use reqwest::Client;
use serde_json::{json, Value};
use std::sync::Arc;
use tokio::sync::RwLock;

#[derive(Clone, Debug)]
pub struct FirebaseConfig {
    pub project_id: Option<String>,
    pub database_id: String,
    pub rtdb_url: Option<String>,
    pub static_token: Option<String>,
}

impl FirebaseConfig {
    pub fn from_env() -> Self {
        let project_id = std::env::var("FIRESTORE_PROJECT_ID")
            .ok()
            .or_else(|| std::env::var("GOOGLE_CLOUD_PROJECT").ok())
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
        let database_id = std::env::var("FIRESTORE_DATABASE_ID")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "(default)".to_string());
        let rtdb_url = std::env::var("FIREBASE_RTDB_URL")
            .ok()
            .map(|s| s.trim().trim_end_matches('/').to_string())
            .filter(|s| !s.is_empty());
        let static_token = std::env::var("FIREBASE_AUTH_TOKEN")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
        Self {
            project_id,
            database_id,
            rtdb_url,
            static_token,
        }
    }

    pub fn is_firestore_enabled(&self) -> bool {
        self.project_id.is_some()
    }

    pub fn is_rtdb_enabled(&self) -> bool {
        self.rtdb_url.is_some()
    }
}

#[derive(Clone)]
pub struct FirebaseClient {
    pub config: FirebaseConfig,
    http: Client,
    cached_token: Arc<RwLock<Option<(String, i64)>>>,
}

impl FirebaseClient {
    pub fn new(config: FirebaseConfig) -> Self {
        Self {
            config,
            http: Client::builder()
                .timeout(std::time::Duration::from_secs(8))
                .build()
                .unwrap_or_else(|_| Client::new()),
            cached_token: Arc::new(RwLock::new(None)),
        }
    }

    pub fn from_env() -> Self {
        Self::new(FirebaseConfig::from_env())
    }

    pub fn global() -> &'static FirebaseClient {
        static GLOBAL: std::sync::OnceLock<FirebaseClient> = std::sync::OnceLock::new();
        GLOBAL.get_or_init(FirebaseClient::from_env)
    }

    /// Obtém token OAuth2 via `FIREBASE_AUTH_TOKEN` ou GCP Metadata Server (Cloud Run).
    pub async fn get_access_token(&self) -> Result<String, String> {
        if let Some(ref tok) = self.config.static_token {
            return Ok(tok.clone());
        }
        let now = chrono::Utc::now().timestamp();
        {
            let guard = self.cached_token.read().await;
            if let Some((tok, exp)) = guard.as_ref() {
                if *exp > now + 60 {
                    return Ok(tok.clone());
                }
            }
        }
        let resp = self
            .http
            .get("http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token")
            .header("Metadata-Flavor", "Google")
            .send()
            .await
            .map_err(|e| format!("Metadata server indisponível: {}", e))?;
        if !resp.status().is_success() {
            return Err(format!("Metadata server HTTP {}", resp.status()));
        }
        let body: Value = resp
            .json()
            .await
            .map_err(|e| format!("Erro ao ler token GCP: {}", e))?;
        let token = body["access_token"]
            .as_str()
            .ok_or_else(|| "access_token ausente no Metadata Server".to_string())?
            .to_string();
        let expires_in = body["expires_in"].as_i64().unwrap_or(3000);
        let mut guard = self.cached_token.write().await;
        *guard = Some((token.clone(), now + expires_in));
        Ok(token)
    }

    /// Salva um documento JSON serializado no Firestore (`collections/{collection}/{doc_id}`).
    pub async fn firestore_set_json(
        &self,
        collection: &str,
        doc_id: &str,
        payload: &Value,
    ) -> Result<(), String> {
        let Some(ref project_id) = self.config.project_id else {
            return Ok(());
        };
        let token = self.get_access_token().await?;
        let url = format!(
            "https://firestore.googleapis.com/v1/projects/{}/databases/{}/documents/{}/{}",
            project_id, self.config.database_id, collection, doc_id
        );
        let raw_json = serde_json::to_string(payload).map_err(|e| e.to_string())?;
        let body = json!({
            "fields": {
                "payload_json": { "stringValue": raw_json },
                "updated_at": { "integerValue": chrono::Utc::now().timestamp().to_string() }
            }
        });
        let resp = self
            .http
            .patch(&url)
            .bearer_auth(token)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Firestore PATCH erro: {}", e))?;
        if !resp.status().is_success() {
            let txt = resp.text().await.unwrap_or_default();
            return Err(format!("Firestore PATCH falhou: {}", txt));
        }
        Ok(())
    }

    /// Salva um documento de log/auditoria no Firestore com campos indexados no topo
    /// (para busca/ordenação direto no Firebase Console) + `payload_json` completo.
    pub async fn firestore_log_entry(
        &self,
        collection: &str,
        doc_id: &str,
        indexed_strings: &[(&str, &str)],
        indexed_ints: &[(&str, i64)],
        payload: &Value,
    ) -> Result<(), String> {
        let Some(ref project_id) = self.config.project_id else {
            return Ok(());
        };
        let token = self.get_access_token().await?;
        let url = format!(
            "https://firestore.googleapis.com/v1/projects/{}/databases/{}/documents/{}/{}",
            project_id, self.config.database_id, collection, doc_id
        );
        let mut raw_json = serde_json::to_string(payload).map_err(|e| e.to_string())?;
        // Proteção contra o limite de 1 MiB por documento do Firestore
        if raw_json.len() > 900_000 {
            let mut end = 900_000;
            while !raw_json.is_char_boundary(end) && end > 0 {
                end -= 1;
            }
            raw_json.truncate(end);
            raw_json.push_str("...[TRUNCATED]");
        }
        let mut fields = serde_json::Map::new();
        for (k, v) in indexed_strings {
            fields.insert((*k).to_string(), json!({ "stringValue": v }));
        }
        for (k, v) in indexed_ints {
            fields.insert((*k).to_string(), json!({ "integerValue": v.to_string() }));
        }
        fields.insert("payload_json".to_string(), json!({ "stringValue": raw_json }));
        fields.insert(
            "updated_at".to_string(),
            json!({ "integerValue": chrono::Utc::now().timestamp_millis().to_string() }),
        );
        let body = json!({ "fields": fields });
        let resp = self
            .http
            .patch(&url)
            .bearer_auth(token)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Firestore LOG PATCH erro: {}", e))?;
        if !resp.status().is_success() {
            let txt = resp.text().await.unwrap_or_default();
            return Err(format!("Firestore LOG PATCH falhou: {}", txt));
        }
        Ok(())
    }

    /// Carrega um documento JSON do Firestore.
    pub async fn firestore_get_json(
        &self,
        collection: &str,
        doc_id: &str,
    ) -> Result<Option<Value>, String> {
        let Some(ref project_id) = self.config.project_id else {
            return Ok(None);
        };
        let token = self.get_access_token().await?;
        let url = format!(
            "https://firestore.googleapis.com/v1/projects/{}/databases/{}/documents/{}/{}",
            project_id, self.config.database_id, collection, doc_id
        );
        let resp = self
            .http
            .get(&url)
            .bearer_auth(token)
            .send()
            .await
            .map_err(|e| format!("Firestore GET erro: {}", e))?;
        if resp.status().as_u16() == 404 {
            return Ok(None);
        }
        if !resp.status().is_success() {
            let txt = resp.text().await.unwrap_or_default();
            return Err(format!("Firestore GET falhou: {}", txt));
        }
        let doc: Value = resp.json().await.map_err(|e| e.to_string())?;
        let Some(raw) = doc["fields"]["payload_json"]["stringValue"].as_str() else {
            return Ok(None);
        };
        let parsed: Value = serde_json::from_str(raw).map_err(|e| e.to_string())?;
        Ok(Some(parsed))
    }

    /// Lista todos os documentos JSON salvos em uma coleção do Firestore.
    pub async fn firestore_list_json(&self, collection: &str) -> Result<Vec<(String, Value)>, String> {
        let Some(ref project_id) = self.config.project_id else {
            return Ok(Vec::new());
        };
        let token = self.get_access_token().await?;
        let url = format!(
            "https://firestore.googleapis.com/v1/projects/{}/databases/{}/documents/{}?pageSize=500",
            project_id, self.config.database_id, collection
        );
        let resp = self
            .http
            .get(&url)
            .bearer_auth(token)
            .send()
            .await
            .map_err(|e| format!("Firestore LIST erro: {}", e))?;
        if resp.status().as_u16() == 404 {
            return Ok(Vec::new());
        }
        if !resp.status().is_success() {
            let txt = resp.text().await.unwrap_or_default();
            return Err(format!("Firestore LIST falhou: {}", txt));
        }
        let body: Value = resp.json().await.map_err(|e| e.to_string())?;
        let mut results = Vec::new();
        if let Some(docs) = body["documents"].as_array() {
            for doc in docs {
                let doc_id = doc["name"]
                    .as_str()
                    .and_then(|n| n.rsplit('/').next())
                    .unwrap_or_default()
                    .to_string();
                if let Some(raw) = doc["fields"]["payload_json"]["stringValue"].as_str() {
                    if let Ok(parsed) = serde_json::from_str::<Value>(raw) {
                        results.push((doc_id, parsed));
                    }
                }
            }
        }
        Ok(results)
    }

    /// Remove um documento de uma coleção do Firestore.
    pub async fn firestore_delete(&self, collection: &str, doc_id: &str) -> Result<(), String> {
        let Some(ref project_id) = self.config.project_id else {
            return Ok(());
        };
        let token = self.get_access_token().await?;
        let url = format!(
            "https://firestore.googleapis.com/v1/projects/{}/databases/{}/documents/{}/{}",
            project_id, self.config.database_id, collection, doc_id
        );
        let resp = self
            .http
            .delete(&url)
            .bearer_auth(token)
            .send()
            .await
            .map_err(|e| format!("Firestore DELETE erro: {}", e))?;
        if resp.status().as_u16() == 404 || resp.status().is_success() {
            return Ok(());
        }
        let txt = resp.text().await.unwrap_or_default();
        Err(format!("Firestore DELETE falhou: {}", txt))
    }

    /// Publica estado ou evento no Firebase Realtime Database (RTDB) para push em tempo real sem WebSockets.
    pub async fn rtdb_put(&self, path: &str, payload: &Value) -> Result<(), String> {
        let Some(ref base_url) = self.config.rtdb_url else {
            return Ok(());
        };
        let clean_path = path.trim_start_matches('/');
        let mut url = format!("{}/{}.json", base_url, clean_path);
        if let Ok(token) = self.get_access_token().await {
            url.push_str(&format!("?access_token={}", token));
        }
        let resp = self
            .http
            .put(&url)
            .json(payload)
            .send()
            .await
            .map_err(|e| format!("RTDB PUT erro: {}", e))?;
        if !resp.status().is_success() {
            let txt = resp.text().await.unwrap_or_default();
            return Err(format!("RTDB PUT falhou: {}", txt));
        }
        Ok(())
    }

    /// Lê estado salvo no Firebase Realtime Database (RTDB).
    pub async fn rtdb_get(&self, path: &str) -> Result<Option<Value>, String> {
        let Some(ref base_url) = self.config.rtdb_url else {
            return Ok(None);
        };
        let clean_path = path.trim_start_matches('/');
        let mut url = format!("{}/{}.json", base_url, clean_path);
        if let Ok(token) = self.get_access_token().await {
            url.push_str(&format!("?access_token={}", token));
        }
        let resp = self
            .http
            .get(&url)
            .send()
            .await
            .map_err(|e| format!("RTDB GET erro: {}", e))?;
        if !resp.status().is_success() {
            let txt = resp.text().await.unwrap_or_default();
            return Err(format!("RTDB GET falhou: {}", txt));
        }
        let val: Value = resp.json().await.map_err(|e| e.to_string())?;
        if val.is_null() {
            Ok(None)
        } else {
            Ok(Some(val))
        }
    }

    /// Valida um Firebase Auth ID Token diretamente na API oficial do Firebase Identity Toolkit
    /// (`accounts:lookup`) e retorna o usuário autenticado com status `email_verified` atualizado.
    pub async fn verify_id_token(&self, id_token: &str) -> Result<FirebaseVerifiedUser, String> {
        let token = id_token.trim();
        if token.is_empty() {
            return Err("Firebase ID token vazio.".to_string());
        }

        let api_key = std::env::var("FIREBASE_WEB_API_KEY")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "AIzaSyBjfUMQeSWGHhHmN_B1QT9B8ctxq9kl0gU".to_string());

        let url = format!(
            "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key={}",
            api_key
        );

        let resp = self
            .http
            .post(&url)
            .json(&json!({ "idToken": token }))
            .send()
            .await
            .map_err(|e| format!("Erro ao validar token no Firebase Auth: {e}"))?;

        if !resp.status().is_success() {
            let txt = resp.text().await.unwrap_or_default();
            eprintln!(">>> [FIREBASE:AUTH] accounts:lookup rejeitou token: {txt}");
            return Err("Sessão do Firebase inválida ou expirada. Faça login novamente.".to_string());
        }

        let body: Value = resp
            .json()
            .await
            .map_err(|e| format!("Resposta inválida do Firebase Auth: {e}"))?;

        let user = body["users"]
            .as_array()
            .and_then(|arr| arr.first())
            .ok_or_else(|| "Usuário não encontrado no Firebase Auth.".to_string())?;

        let uid = user["localId"]
            .as_str()
            .ok_or_else(|| "UID ausente no retorno do Firebase Auth.".to_string())?
            .to_string();
        let email = user["email"]
            .as_str()
            .ok_or_else(|| "E-mail ausente na conta Firebase.".to_string())?
            .trim()
            .to_lowercase();
        let email_verified = user["emailVerified"].as_bool().unwrap_or(false);
        let display_name = user["displayName"]
            .as_str()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        Ok(FirebaseVerifiedUser {
            uid,
            email,
            email_verified,
            display_name,
        })
    }
}

#[derive(Clone, Debug)]
pub struct FirebaseVerifiedUser {
    pub uid: String,
    pub email: String,
    pub email_verified: bool,
    pub display_name: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_firebase_config_disabled_by_default() {
        let cfg = FirebaseConfig {
            project_id: None,
            database_id: "loreia".to_string(),
            rtdb_url: None,
            static_token: None,
        };
        assert!(!cfg.is_firestore_enabled());
        assert!(!cfg.is_rtdb_enabled());
        assert_eq!(cfg.database_id, "loreia");
    }
}
