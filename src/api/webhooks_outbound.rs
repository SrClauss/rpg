use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::{delete, get},
    Json, Router,
};
use chrono::Utc;
use serde::Deserialize;
use serde_json::{json, Value};
use uuid::Uuid;

use crate::api::state::ServerState;
use crate::webhooks::validate_webhook_url;

#[derive(Deserialize)]
pub struct CreateWebhookRequest {
    pub url: String,
    pub secret: String,
    #[serde(default)]
    pub events: Vec<String>,
}

pub async fn create_campaign_webhook(
    State(state): State<ServerState>,
    Path(campaign_id): Path<String>,
    Json(req): Json<CreateWebhookRequest>,
) -> (StatusCode, Json<Value>) {
    let allow_local = std::env::var("ALLOW_LOCAL_WEBHOOKS").as_deref() == Ok("true");
    if let Err(err) = validate_webhook_url(&req.url, allow_local) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": err })),
        );
    }

    let Some(pool) = &state.db else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Database pool not initialized" })),
        );
    };

    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    let events_json = serde_json::to_string(&req.events).unwrap_or_else(|_| "[]".to_string());

    let res = sqlx::query(
        "INSERT INTO campaign_webhooks (id, campaign_id, url, secret, events_json, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)",
    )
    .bind(&id)
    .bind(&campaign_id)
    .bind(&req.url)
    .bind(&req.secret)
    .bind(&events_json)
    .bind(&now)
    .execute(pool)
    .await;

    match res {
        Ok(_) => (
            StatusCode::CREATED,
            Json(json!({
                "id": id,
                "campaign_id": campaign_id,
                "url": req.url,
                "events": req.events,
                "is_active": true,
                "created_at": now
            })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

pub async fn list_campaign_webhooks(
    State(state): State<ServerState>,
    Path(campaign_id): Path<String>,
) -> (StatusCode, Json<Value>) {
    let Some(pool) = &state.db else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Database pool not initialized" })),
        );
    };

    let rows: Result<Vec<(String, String, String, i64, String)>, _> = sqlx::query_as(
        "SELECT id, url, events_json, is_active, created_at FROM campaign_webhooks WHERE campaign_id = ?",
    )
    .bind(&campaign_id)
    .fetch_all(pool)
    .await;

    match rows {
        Ok(list) => {
            let items: Vec<Value> = list
                .into_iter()
                .map(|(id, url, events_json, is_active, created_at)| {
                    let events: Value = serde_json::from_str(&events_json).unwrap_or(json!([]));
                    json!({
                        "id": id,
                        "url": url,
                        "events": events,
                        "is_active": is_active != 0,
                        "created_at": created_at
                    })
                })
                .collect();
            (StatusCode::OK, Json(json!({ "webhooks": items })))
        }
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

pub async fn delete_campaign_webhook(
    State(state): State<ServerState>,
    Path((campaign_id, wid)): Path<(String, String)>,
) -> (StatusCode, Json<Value>) {
    let Some(pool) = &state.db else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Database pool not initialized" })),
        );
    };

    let res = sqlx::query("DELETE FROM campaign_webhooks WHERE id = ? AND campaign_id = ?")
        .bind(&wid)
        .bind(&campaign_id)
        .execute(pool)
        .await;

    match res {
        Ok(r) if r.rows_affected() > 0 => (StatusCode::OK, Json(json!({ "deleted": true }))),
        Ok(_) => (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Webhook not found" })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

pub fn webhooks_outbound_router() -> Router<ServerState> {
    Router::new()
        .route(
            "/api/campaigns/{id}/webhooks",
            get(list_campaign_webhooks).post(create_campaign_webhook),
        )
        .route(
            "/api/campaigns/{id}/webhooks/{wid}",
            delete(delete_campaign_webhook),
        )
}
