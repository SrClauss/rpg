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
