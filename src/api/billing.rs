use axum::{
    body::Bytes,
    extract::{Query, State},
    http::{HeaderMap, StatusCode},
    routing::{get, post},
    Json, Router,
};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::api::state::{extract_bearer_token, ServerState};
use crate::billing::{
    credit_pack, get_user_ledger, get_wallet_balance, stripe::verify_stripe_signature,
};

#[derive(Deserialize)]
pub struct BalanceQuery {
    pub user_id: String,
}

#[derive(Deserialize)]
pub struct LedgerQuery {
    pub user_id: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

#[derive(Deserialize)]
pub struct PortalRequest {
    pub return_url: Option<String>,
}

pub async fn get_billing_catalog() -> (StatusCode, Json<Value>) {
    (
        StatusCode::OK,
        Json(json!({
            "packs": [
                { "id": "pack_100", "tokens": 100, "price_usd_cents": 499 },
                { "id": "pack_500", "tokens": 500, "price_usd_cents": 1999 },
                { "id": "pack_2000", "tokens": 2000, "price_usd_cents": 6999 }
            ],
            "subscriptions": [
                {
                    "id": "guildmaster_pro_monthly",
                    "name": "Guildmaster Pro",
                    "price_usd_cents": 1499,
                    "monthly_tokens": 450,
                    "rollover_cap": 900,
                    "pack_discount_pct": 15
                }
            ]
        })),
    )
}

pub async fn get_balance(
    State(state): State<ServerState>,
    Query(query): Query<BalanceQuery>,
) -> (StatusCode, Json<Value>) {
    let Some(pool) = &state.db else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Database pool not initialized" })),
        );
    };

    match get_wallet_balance(pool, &query.user_id).await {
        Ok(bal) => (
            StatusCode::OK,
            Json(json!({
                "user_id": query.user_id,
                "starter_balance": bal.starter_balance,
                "sub_balance": bal.sub_balance,
                "pack_balance": bal.pack_balance,
                "total_balance": bal.total(),
            })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": format!("{e:?}") })),
        ),
    }
}

pub async fn handle_stripe_webhook(
    State(state): State<ServerState>,
    headers: HeaderMap,
    body: Bytes,
) -> (StatusCode, Json<Value>) {
    let secret = std::env::var("STRIPE_WEBHOOK_SECRET").unwrap_or_else(|_| "whsec_dev".to_string());
    let sig_header = headers
        .get("stripe-signature")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");

    let now = chrono::Utc::now().timestamp();
    if let Err(err) = verify_stripe_signature(sig_header, &body, &secret, now) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": err })),
        );
    }

    let event: Value = match serde_json::from_slice(&body) {
        Ok(v) => v,
        Err(_) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": "Invalid JSON payload" })),
            )
        }
    };

    let event_id = event["id"].as_str().unwrap_or("");
    let event_type = event["type"].as_str().unwrap_or("");

    if event_type == "checkout.session.completed" {
        if let Some(pool) = &state.db {
            let user_id = event["data"]["object"]["metadata"]["user_id"]
                .as_str()
                .unwrap_or("");
            let tokens = event["data"]["object"]["metadata"]["tokens"]
                .as_str()
                .and_then(|s| s.parse::<i64>().ok())
                .unwrap_or(0);

            if !user_id.is_empty() && tokens > 0 {
                if let Err(e) = credit_pack(pool, user_id, tokens, event_id).await {
                    return (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        Json(json!({ "status": "error", "message": format!("{e:?}") })),
                    );
                }
            }
        }
    }

    (StatusCode::OK, Json(json!({ "received": true, "event_id": event_id })))
}

#[derive(Deserialize)]
pub struct CheckoutRequest {
    pub user_id: String,
    pub price_id: String,
    pub mode: Option<String>, // "payment" | "subscription"
    pub success_url: Option<String>,
    pub cancel_url: Option<String>,
}

pub async fn create_checkout_session(
    Json(req): Json<CheckoutRequest>,
) -> (StatusCode, Json<Value>) {
    let secret = std::env::var("STRIPE_SECRET_KEY").unwrap_or_default();
    let success_url = req
        .success_url
        .unwrap_or_else(|| "http://localhost:5173/billing/success".to_string());
    let cancel_url = req
        .cancel_url
        .unwrap_or_else(|| "http://localhost:5173/billing/cancel".to_string());
    let mode = req.mode.unwrap_or_else(|| "payment".to_string());

    if secret.is_empty() || secret == "dummy_key" {
        return (
            StatusCode::OK,
            Json(json!({
                "status": "dev_fallback",
                "checkout_url": format!("{success_url}?session_id=cs_test_dev_{}", req.price_id),
                "mode": mode,
                "user_id": req.user_id,
            })),
        );
    }

    let client = reqwest::Client::new();
    let res = client
        .post("https://api.stripe.com/v1/checkout/sessions")
        .bearer_auth(&secret)
        .form(&[
            ("mode", mode.as_str()),
            ("line_items[0][price]", req.price_id.as_str()),
            ("line_items[0][quantity]", "1"),
            ("success_url", success_url.as_str()),
            ("cancel_url", cancel_url.as_str()),
            ("metadata[user_id]", req.user_id.as_str()),
        ])
        .send()
        .await;

    match res {
        Ok(resp) if resp.status().is_success() => {
            let body: Value = resp.json().await.unwrap_or_else(|_| json!({}));
            (
                StatusCode::OK,
                Json(json!({
                    "status": "ok",
                    "session_id": body["id"],
                    "checkout_url": body["url"],
                })),
            )
        }
        Ok(resp) => (
            StatusCode::BAD_GATEWAY,
            Json(json!({ "status": "error", "message": format!("Stripe HTTP {}", resp.status()) })),
        ),
        Err(e) => (
            StatusCode::BAD_GATEWAY,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

pub async fn get_ledger(
    headers: HeaderMap,
    State(state): State<ServerState>,
    Query(query): Query<LedgerQuery>,
) -> (StatusCode, Json<Value>) {
    let Some(pool) = &state.db else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Database pool not initialized" })),
        );
    };

    let user_id = if let Some(tok) = extract_bearer_token(&headers) {
        match state.user_store.get_user_by_token(&tok).await {
            Some(u) => u.id,
            None => {
                return (
                    StatusCode::UNAUTHORIZED,
                    Json(json!({ "status": "error", "message": "Sessão inválida ou expirada." })),
                );
            }
        }
    } else if let Some(uid) = query.user_id {
        uid
    } else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Autenticação necessária." })),
        );
    };

    let limit = query.limit.unwrap_or(50);
    let offset = query.offset.unwrap_or(0);

    match get_user_ledger(pool, &user_id, limit, offset).await {
        Ok(entries) => (
            StatusCode::OK,
            Json(json!({
                "status": "ok",
                "user_id": user_id,
                "entries": entries,
            })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": format!("{e:?}") })),
        ),
    }
}

pub async fn create_portal_session(
    headers: HeaderMap,
    State(state): State<ServerState>,
    Json(req): Json<PortalRequest>,
) -> (StatusCode, Json<Value>) {
    let Some(tok) = extract_bearer_token(&headers) else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Token não fornecido." })),
        );
    };
    let Some(user) = state.user_store.get_user_by_token(&tok).await else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Sessão inválida ou expirada." })),
        );
    };
    let return_url = req
        .return_url
        .unwrap_or_else(|| "http://localhost:5173/app/billing".to_string());

    (
        StatusCode::OK,
        Json(json!({
            "status": "dev_fallback",
            "portal_url": format!("{return_url}?portal=demo&user={}", user.id),
        })),
    )
}

pub fn billing_router() -> Router<ServerState> {
    Router::new()
        .route("/api/billing/catalog", get(get_billing_catalog))
        .route("/api/billing/balance", get(get_balance))
        .route("/api/billing/ledger", get(get_ledger))
        .route("/api/billing/checkout", post(create_checkout_session))
        .route("/api/billing/portal", post(create_portal_session))
        .route("/api/webhooks/stripe", post(handle_stripe_webhook))
}
