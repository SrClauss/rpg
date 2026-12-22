use axum::{
    extract::FromRequestParts,
    http::{request::Parts, StatusCode},
    Json,
};
use serde_json::{json, Value};

use crate::api::state::{extract_bearer_token, ServerState};

/// Extrator Axum que exige um Bearer token válido no `UserStore`.
#[derive(Debug, Clone)]
pub struct AuthUser {
    pub user_id: String,
    pub role: String,
    pub plan: String,
}

impl FromRequestParts<ServerState> for AuthUser {
    type Rejection = (StatusCode, Json<Value>);

    async fn from_request_parts(
        parts: &mut Parts,
        state: &ServerState,
    ) -> Result<Self, Self::Rejection> {
        let token = extract_bearer_token(&parts.headers).ok_or_else(|| {
            (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "status": "error", "message": "Missing Bearer token" })),
            )
        })?;

        let user = state.user_store.get_user_by_token(&token).await.ok_or_else(|| {
            (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "status": "error", "message": "Invalid or expired token" })),
            )
        })?;

        Ok(AuthUser {
            user_id: user.id,
            role: user.role,
            plan: user.plan,
        })
    }
}

/// Extrator opcional: retorna `Some(AuthUser)` se houver Bearer token válido, ou `None` caso contrário.
#[derive(Debug, Clone)]
pub struct OptionalAuthUser(pub Option<AuthUser>);

impl FromRequestParts<ServerState> for OptionalAuthUser {
    type Rejection = std::convert::Infallible;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &ServerState,
    ) -> Result<Self, Self::Rejection> {
        let auth = match extract_bearer_token(&parts.headers) {
            Some(token) => state
                .user_store
                .get_user_by_token(&token)
                .await
                .map(|user| AuthUser {
                    user_id: user.id,
                    role: user.role,
                    plan: user.plan,
                }),
            None => None,
        };
        Ok(OptionalAuthUser(auth))
    }
}

fn extract_campaign_id_from_path(path: &str) -> Option<String> {
    let parts: Vec<&str> = path.split('/').filter(|s| !s.is_empty()).collect();
    for (idx, seg) in parts.iter().enumerate() {
        if (*seg == "campaigns" || *seg == "campaign") && idx + 1 < parts.len() {
            let candidate = parts[idx + 1];
            if candidate != "create"
                && candidate != "list"
                && candidate != "saved"
                && candidate != "premises"
                && candidate != "import"
            {
                return Some(candidate.to_string());
            }
        }
    }
    None
}

/// Middleware global que registra todas as rotas `/api/*` no Firestore (`http_route_logs`)
/// em background (sem bloquear latência da requisição e sem vazar tokens/senhas).
pub async fn firestore_route_logger(
    axum::extract::State(state): axum::extract::State<ServerState>,
    req: axum::extract::Request,
    next: axum::middleware::Next,
) -> axum::response::Response {
    let method = req.method().as_str().to_string();
    let path = req.uri().path().to_string();

    // Ignora healthcheck e OPTIONS (preflight CORS) para manter logs limpos
    if method == "OPTIONS" || path == "/api/health" || !path.starts_with("/api/") {
        return next.run(req).await;
    }

    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_firestore_enabled() {
        return next.run(req).await;
    }

    let query = req.uri().query().unwrap_or("").to_string();
    let campaign_id = extract_campaign_id_from_path(&path).unwrap_or_default();
    let bearer = extract_bearer_token(req.headers());
    let started = std::time::Instant::now();

    let response = next.run(req).await;
    let status = response.status().as_u16() as i64;
    let duration_ms = started.elapsed().as_millis() as i64;

    let user_store = state.user_store.clone();
    tokio::spawn(async move {
        let (user_id, user_email) = match bearer {
            Some(tok) => match user_store.get_user_by_token(&tok).await {
                Some(u) => (u.id, u.email),
                None => (String::new(), String::new()),
            },
            None => (String::new(), String::new()),
        };
        let now = chrono::Utc::now();
        let doc_id = format!(
            "{}_{}",
            now.timestamp_millis(),
            &uuid::Uuid::new_v4().simple().to_string()[..8]
        );
        let ts = now.to_rfc3339();
        let payload = json!({
            "timestamp": ts,
            "method": method,
            "path": path,
            "query": query,
            "status": status,
            "duration_ms": duration_ms,
            "user_id": user_id,
            "user_email": user_email,
            "campaign_id": campaign_id,
        });
        let _ = fb
            .firestore_log_entry(
                "http_route_logs",
                &doc_id,
                &[
                    ("timestamp", &ts),
                    ("method", &method),
                    ("path", &path),
                    ("user_email", &user_email),
                    ("campaign_id", &campaign_id),
                ],
                &[("status", status), ("duration_ms", duration_ms)],
                &payload,
            )
            .await;
    });

    response
}
