use axum::{
    http::{HeaderMap, StatusCode},
    response::Json,
    routing::{get, post},
    Router,
};
use serde_json::{json, Value};

use crate::api::models::{
    ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest,
    UpdateProfileRequest, VerifyEmailRequest,
};
use crate::api::state::{extract_bearer_token, ServerState};
use crate::auth::mailer;
use crate::billing::grant_starter_tokens;

pub fn auth_router() -> Router<ServerState> {
    Router::new()
        .route("/api/auth/register", post(auth_register))
        .route("/api/auth/login", post(auth_login))
        .route("/api/auth/me", get(auth_me).patch(auth_update_me))
        .route("/api/auth/logout", post(auth_logout))
        .route("/api/auth/verify-email", post(auth_verify_email))
        .route("/api/auth/resend-verification", post(auth_resend_verification))
        .route("/api/auth/forgot-password", post(auth_forgot_password))
        .route("/api/auth/reset-password", post(auth_reset_password))
        .route("/api/admin/auth/login", post(admin_auth_login))
}

pub async fn auth_register(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<RegisterRequest>,
) -> (StatusCode, Json<Value>) {
    match state
        .user_store
        .register(
            &req.email,
            &req.name,
            &req.password,
            req.preferred_locale.as_deref(),
        )
        .await
    {
        Ok((user, token, verification_token)) => {
            mailer::send_verification_email(&user.email, &verification_token, &user.preferred_locale)
                .await;
            (
                StatusCode::CREATED,
                Json(json!({
                    "status": "success",
                    "token": token,
                    "user": user,
                    "verification_required": true,
                    "message": "Conta criada com sucesso. Verifique seu e-mail para liberar 25 Mission Tokens."
                })),
            )
        }
        Err(err) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": err })),
        ),
    }
}

pub async fn auth_verify_email(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<VerifyEmailRequest>,
) -> (StatusCode, Json<Value>) {
    match state.user_store.verify_email(&req.token).await {
        Ok(user) => {
            let mut starter_granted = false;
            if let Some(pool) = &state.db {
                if let Ok(granted) = grant_starter_tokens(pool, &user.id).await {
                    starter_granted = granted;
                }
            }
            (
                StatusCode::OK,
                Json(json!({
                    "status": "success",
                    "user": user,
                    "starter_tokens_granted": starter_granted,
                    "message": "E-mail verificado com sucesso! Seus 25 Mission Tokens foram liberados."
                })),
            )
        }
        Err(err) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": err })),
        ),
    }
}

pub async fn auth_resend_verification(
    headers: HeaderMap,
    axum::extract::State(state): axum::extract::State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let Some(token) = extract_bearer_token(&headers) else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Token não fornecido." })),
        );
    };
    let Some(user) = state.user_store.get_user_by_token(&token).await else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Sessão inválida ou expirada." })),
        );
    };
    match state.user_store.regenerate_verification_token(&user.id).await {
        Ok((email, new_tok, locale)) => {
            mailer::send_verification_email(&email, &new_tok, &locale).await;
            (
                StatusCode::OK,
                Json(json!({
                    "status": "success",
                    "message": "Novo link de verificação enviado."
                })),
            )
        }
        Err(err) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": err })),
        ),
    }
}

pub async fn auth_forgot_password(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<ForgotPasswordRequest>,
) -> (StatusCode, Json<Value>) {
    if let Ok(Some((email, reset_token, locale))) = state.user_store.create_reset_token(&req.email).await {
        mailer::send_password_reset_email(&email, &reset_token, &locale).await;
    }
    // Resposta genérica para evitar enumeração de contas
    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "message": "Se o e-mail existir, enviamos instruções de redefinição."
        })),
    )
}

pub async fn auth_reset_password(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<ResetPasswordRequest>,
) -> (StatusCode, Json<Value>) {
    match state.user_store.reset_password(&req.token, &req.new_password).await {
        Ok(()) => (
            StatusCode::OK,
            Json(json!({
                "status": "success",
                "message": "Senha redefinida com sucesso."
            })),
        ),
        Err(err) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": err })),
        ),
    }
}

pub async fn auth_update_me(
    headers: HeaderMap,
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<UpdateProfileRequest>,
) -> (StatusCode, Json<Value>) {
    let Some(token) = extract_bearer_token(&headers) else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Token não fornecido." })),
        );
    };
    let Some(user) = state.user_store.get_user_by_token(&token).await else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Sessão inválida ou expirada." })),
        );
    };
    match state
        .user_store
        .update_profile(&user.id, req.name.as_deref(), req.preferred_locale.as_deref())
        .await
    {
        Ok(updated) => (
            StatusCode::OK,
            Json(json!({ "status": "ok", "user": updated })),
        ),
        Err(err) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": err })),
        ),
    }
}

pub async fn auth_login(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<LoginRequest>,
) -> (StatusCode, Json<Value>) {
    match state.user_store.login(&req.email, &req.password).await {
        Ok((user, token)) => (
            StatusCode::OK,
            Json(json!({
                "status": "success",
                "token": token,
                "user": user,
                "message": "Login realizado com sucesso."
            })),
        ),
        Err(err) => (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": err })),
        ),
    }
}

pub async fn admin_auth_login(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<LoginRequest>,
) -> (StatusCode, Json<Value>) {
    match state.user_store.login_admin(&req.email, &req.password).await {
        Ok((user, token)) => (
            StatusCode::OK,
            Json(json!({
                "status": "success",
                "token": token,
                "user": user,
                "message": "Acesso administrativo autenticado com sucesso."
            })),
        ),
        Err(err) => (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": err })),
        ),
    }
}

pub async fn auth_me(
    headers: HeaderMap,
    axum::extract::State(state): axum::extract::State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let token = match extract_bearer_token(&headers) {
        Some(t) => t,
        None => {
            return (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "status": "error", "message": "Token não fornecido." })),
            );
        }
    };

    match state.user_store.get_user_by_token(&token).await {
        Some(user) => (StatusCode::OK, Json(json!({ "status": "ok", "user": user }))),
        None => (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Sessão inválida ou expirada." })),
        ),
    }
}

pub async fn auth_logout(
    headers: HeaderMap,
    axum::extract::State(state): axum::extract::State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Some(token) = extract_bearer_token(&headers) {
        state.user_store.logout(&token).await;
    }
    (StatusCode::OK, Json(json!({ "status": "ok", "message": "Logout realizado com sucesso." })))
}
