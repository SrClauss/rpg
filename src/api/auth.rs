use axum::{
    http::{HeaderMap, StatusCode},
    response::Json,
    routing::{get, post},
    Router,
};
use serde_json::{json, Value};

use crate::api::models::{
    FirebaseAuthRequest, ForgotPasswordRequest, LoginRequest, RegisterRequest,
    ResetPasswordRequest, UpdateProfileRequest, ValidateInviteRequest, VerifyEmailRequest,
};
use crate::api::state::{extract_bearer_token, ServerState};
use crate::auth::mailer;
use crate::billing::grant_starter_tokens;
use crate::firebase::FirebaseClient;

pub fn auth_router() -> Router<ServerState> {
    Router::new()
        .route("/api/auth/register", post(auth_register))
        .route("/api/auth/login", post(auth_login))
        .route("/api/auth/firebase", post(auth_firebase))
        .route("/api/auth/invite/validate", post(auth_validate_invite))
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
    let invite_code = req
        .invite_code
        .as_deref()
        .map(|s| s.trim().to_uppercase())
        .unwrap_or_default();

    if invite_code.is_empty() {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({
                "status": "error",
                "message": "Registro permitido apenas com código de convite."
            })),
        );
    }

    let Some(pool) = state.db.as_ref() else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "status": "error",
                "message": "Banco de dados de convites indisponível."
            })),
        );
    };

    // Valida existência/estado para mensagem amigável e reserva slot atomicamente (anti-TOCTOU)
    let row: Option<(i64, i64, i64)> = sqlx::query_as(
        "SELECT max_uses, uses, active FROM invite_codes WHERE code = ?",
    )
    .bind(&invite_code)
    .fetch_optional(pool)
    .await
    .unwrap_or(None);

    let Some((max_uses, uses, active)) = row else {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({
                "status": "error",
                "message": "Código de convite inválido."
            })),
        );
    };

    if active == 0 {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({
                "status": "error",
                "message": "Este código de convite foi revogado."
            })),
        );
    }

    if uses >= max_uses {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({
                "status": "error",
                "message": "Este código de convite já atingiu o limite de usos."
            })),
        );
    }

    // Reserva atômica: impede dois registros concorrentes de consumir o mesmo convite
    let reserve_res = sqlx::query(
        "UPDATE invite_codes SET uses = uses + 1 WHERE code = ? AND active = 1 AND uses < max_uses",
    )
    .bind(&invite_code)
    .execute(pool)
    .await;

    match reserve_res {
        Ok(res) if res.rows_affected() == 1 => {}
        Ok(_) => {
            return (
                StatusCode::FORBIDDEN,
                Json(json!({
                    "status": "error",
                    "message": "Este código de convite já atingiu o limite de usos ou foi revogado."
                })),
            );
        }
        Err(err) => {
            eprintln!(">>> [AUTH:ERROR] Falha ao reservar convite {invite_code}: {err}");
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({
                    "status": "error",
                    "message": "Erro interno ao validar código de convite."
                })),
            );
        }
    }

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
            // Atualiza histórico de emails usados no convite
            if let Ok(Some((used_by_json,))) = sqlx::query_as::<_, (String,)>(
                "SELECT used_by_emails FROM invite_codes WHERE code = ?",
            )
            .bind(&invite_code)
            .fetch_optional(pool)
            .await
            {
                let mut used_by: Vec<String> =
                    serde_json::from_str(&used_by_json).unwrap_or_default();
                used_by.push(user.email.clone());
                let updated_used_by =
                    serde_json::to_string(&used_by).unwrap_or_else(|_| "[]".to_string());
                let _ = sqlx::query("UPDATE invite_codes SET used_by_emails = ? WHERE code = ?")
                    .bind(&updated_used_by)
                    .bind(&invite_code)
                    .execute(pool)
                    .await;
                crate::api::admin::sync_invite_to_firestore(pool, &invite_code).await;
            }

            let (email_sent, email_error, msg) = match mailer::send_verification_email(
                &user.email,
                &verification_token,
                &user.preferred_locale,
            )
            .await
            {
                Ok(true) => (
                    true,
                    None,
                    "Conta criada com sucesso. Verifique seu e-mail para liberar 25 Mission Tokens.",
                ),
                Ok(false) => (
                    false,
                    Some("Serviço de e-mail em modo desenvolvimento (link exibido no log do servidor).".to_string()),
                    "Conta criada com sucesso. Em modo dev, use o token de verificação exibido no log do servidor.",
                ),
                Err(err) => (
                    false,
                    Some(err),
                    "Conta criada, mas não foi possível enviar o e-mail de verificação agora. Use o botão de reenvio na próxima tela.",
                ),
            };

            (
                StatusCode::CREATED,
                Json(json!({
                    "status": "success",
                    "token": token,
                    "user": user,
                    "verification_required": true,
                    "email_sent": email_sent,
                    "email_error": email_error,
                    "message": msg
                })),
            )
        }
        Err(err) => {
            // Reverte a reserva do convite se o cadastro falhou (ex: email duplicado ou senha curta)
            let _ = sqlx::query(
                "UPDATE invite_codes SET uses = CASE WHEN uses > 0 THEN uses - 1 ELSE 0 END WHERE code = ?",
            )
            .bind(&invite_code)
            .execute(pool)
            .await;

            (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": err })),
            )
        }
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
            match mailer::send_verification_email(&email, &new_tok, &locale).await {
                Ok(true) => (
                    StatusCode::OK,
                    Json(json!({
                        "status": "success",
                        "email_sent": true,
                        "message": "Novo link de verificação enviado. Verifique sua caixa de entrada e o Spam."
                    })),
                ),
                Ok(false) => (
                    StatusCode::OK,
                    Json(json!({
                        "status": "success",
                        "email_sent": false,
                        "message": "Modo desenvolvimento: novo link de verificação registrado no log do servidor."
                    })),
                ),
                Err(err) => (
                    StatusCode::BAD_GATEWAY,
                    Json(json!({
                        "status": "error",
                        "email_sent": false,
                        "message": err
                    })),
                ),
            }
        }
        Err((true, err)) => (
            StatusCode::TOO_MANY_REQUESTS,
            Json(json!({ "status": "error", "message": err })),
        ),
        Err((false, err)) => (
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
        if let Err(err) = mailer::send_password_reset_email(&email, &reset_token, &locale).await {
            eprintln!(">>> [AUTH:ERROR] Falha ao enviar e-mail de reset para {email}: {err}");
        }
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

/// Pré-valida um código de convite sem consumi-lo (evita criar contas órfãs no Firebase Auth).
pub async fn auth_validate_invite(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<ValidateInviteRequest>,
) -> (StatusCode, Json<Value>) {
    let invite_code = req.invite_code.trim().to_uppercase();
    if invite_code.is_empty() {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({
                "status": "error",
                "message": "Registro permitido apenas com código de convite."
            })),
        );
    }
    let Some(pool) = state.db.as_ref() else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "status": "error",
                "message": "Banco de dados de convites indisponível."
            })),
        );
    };

    let row: Option<(i64, i64, i64)> = sqlx::query_as(
        "SELECT max_uses, uses, active FROM invite_codes WHERE code = ?",
    )
    .bind(&invite_code)
    .fetch_optional(pool)
    .await
    .unwrap_or(None);

    let Some((max_uses, uses, active)) = row else {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "status": "error", "message": "Código de convite inválido." })),
        );
    };
    if active == 0 {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "status": "error", "message": "Este código de convite foi revogado." })),
        );
    }
    if uses >= max_uses {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "status": "error", "message": "Este código de convite já atingiu o limite de usos." })),
        );
    }

    (StatusCode::OK, Json(json!({ "status": "ok", "valid": true })))
}

/// Troca um Firebase Auth ID Token validado por uma sessão do backend Rust,
/// sincroniza `email_verified` e libera os 25 Mission Tokens automaticamente quando verificado.
pub async fn auth_firebase(
    axum::extract::State(state): axum::extract::State<ServerState>,
    Json(req): Json<FirebaseAuthRequest>,
) -> (StatusCode, Json<Value>) {
    let fb_user = match FirebaseClient::global().verify_id_token(&req.id_token).await {
        Ok(u) => u,
        Err(err) => {
            return (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "status": "error", "message": err })),
            );
        }
    };

    let already_exists = state.user_store.user_exists_by_email(&fb_user.email).await;
    let mut reserved_invite: Option<String> = None;

    if !already_exists {
        let invite_code = req
            .invite_code
            .as_deref()
            .map(|s| s.trim().to_uppercase())
            .unwrap_or_default();

        if invite_code.is_empty() {
            return (
                StatusCode::FORBIDDEN,
                Json(json!({
                    "status": "error",
                    "invite_required": true,
                    "message": "Registro permitido apenas com código de convite."
                })),
            );
        }

        let Some(pool) = state.db.as_ref() else {
            return (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(json!({
                    "status": "error",
                    "message": "Banco de dados de convites indisponível."
                })),
            );
        };

        let row: Option<(i64, i64, i64)> = sqlx::query_as(
            "SELECT max_uses, uses, active FROM invite_codes WHERE code = ?",
        )
        .bind(&invite_code)
        .fetch_optional(pool)
        .await
        .unwrap_or(None);

        let Some((max_uses, uses, active)) = row else {
            return (
                StatusCode::FORBIDDEN,
                Json(json!({
                    "status": "error",
                    "invite_required": true,
                    "message": "Código de convite inválido."
                })),
            );
        };
        if active == 0 {
            return (
                StatusCode::FORBIDDEN,
                Json(json!({
                    "status": "error",
                    "invite_required": true,
                    "message": "Este código de convite foi revogado."
                })),
            );
        }
        if uses >= max_uses {
            return (
                StatusCode::FORBIDDEN,
                Json(json!({
                    "status": "error",
                    "invite_required": true,
                    "message": "Este código de convite já atingiu o limite de usos."
                })),
            );
        }

        match sqlx::query(
            "UPDATE invite_codes SET uses = uses + 1 WHERE code = ? AND active = 1 AND uses < max_uses",
        )
        .bind(&invite_code)
        .execute(pool)
        .await
        {
            Ok(res) if res.rows_affected() == 1 => {
                reserved_invite = Some(invite_code);
            }
            Ok(_) => {
                return (
                    StatusCode::FORBIDDEN,
                    Json(json!({
                        "status": "error",
                        "invite_required": true,
                        "message": "Este código de convite já atingiu o limite de usos ou foi revogado."
                    })),
                );
            }
            Err(err) => {
                eprintln!(">>> [AUTH:ERROR] Falha ao reservar convite {invite_code}: {err}");
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({ "status": "error", "message": "Erro interno ao validar convite." })),
                );
            }
        }
    }

    let preferred_name = req
        .name
        .as_deref()
        .filter(|s| !s.trim().is_empty())
        .or(fb_user.display_name.as_deref());

    match state
        .user_store
        .sync_firebase_user(
            &fb_user.email,
            preferred_name,
            fb_user.email_verified,
            req.preferred_locale.as_deref(),
        )
        .await
    {
        Ok((user, token, is_new)) => {
            if let (Some(code), Some(pool)) = (reserved_invite.as_ref(), state.db.as_ref()) {
                if is_new {
                    if let Ok(Some((used_by_json,))) = sqlx::query_as::<_, (String,)>(
                        "SELECT used_by_emails FROM invite_codes WHERE code = ?",
                    )
                    .bind(code)
                    .fetch_optional(pool)
                    .await
                    {
                        let mut used_by: Vec<String> =
                            serde_json::from_str(&used_by_json).unwrap_or_default();
                        used_by.push(user.email.clone());
                        let updated =
                            serde_json::to_string(&used_by).unwrap_or_else(|_| "[]".to_string());
                        let _ = sqlx::query("UPDATE invite_codes SET used_by_emails = ? WHERE code = ?")
                            .bind(&updated)
                            .bind(code)
                            .execute(pool)
                            .await;
                        crate::api::admin::sync_invite_to_firestore(pool, code).await;
                    }
                } else {
                    // Race raro: usuário já existia, devolve a reserva do convite
                    let _ = sqlx::query(
                        "UPDATE invite_codes SET uses = CASE WHEN uses > 0 THEN uses - 1 ELSE 0 END WHERE code = ?",
                    )
                    .bind(code)
                    .execute(pool)
                    .await;
                }
            }

            let mut starter_granted = false;
            if user.email_verified {
                if let Some(pool) = &state.db {
                    if let Ok(granted) = grant_starter_tokens(pool, &user.id).await {
                        starter_granted = granted;
                    }
                }
            }

            let status = if is_new { StatusCode::CREATED } else { StatusCode::OK };
            (
                status,
                Json(json!({
                    "status": "success",
                    "token": token,
                    "user": user,
                    "starter_tokens_granted": starter_granted,
                    "verification_required": !user.email_verified,
                    "message": if user.email_verified {
                        "Autenticado com sucesso."
                    } else {
                        "Conta criada com sucesso. Verifique seu e-mail para liberar 25 Mission Tokens."
                    }
                })),
            )
        }
        Err(err) => {
            if let (Some(code), Some(pool)) = (reserved_invite.as_ref(), state.db.as_ref()) {
                let _ = sqlx::query(
                    "UPDATE invite_codes SET uses = CASE WHEN uses > 0 THEN uses - 1 ELSE 0 END WHERE code = ?",
                )
                .bind(code)
                .execute(pool)
                .await;
            }
            (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": err })),
            )
        }
    }
}
