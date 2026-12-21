use axum::{
    extract::{Path, Query, State},
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use sqlx::Row;
use uuid::Uuid;

use crate::api::error::{ApiError, ApiResult};
use crate::api::state::ServerState;
use crate::narrative::author_voices::{
    get_by_id, list_traditions, random_voice, search_voices, should_record_tone_stats,
    total_count, AuthorVoice, AuthorVoiceMatch, TraditionSummary,
};

#[derive(Debug, Deserialize)]
pub struct ToneSearchQuery {
    pub q: Option<String>,
    pub tradition: Option<String>,
    pub country: Option<String>,
    pub limit: Option<usize>,
}

#[derive(Debug, Serialize)]
pub struct ToneSearchResponse {
    pub total_catalog: usize,
    pub count: usize,
    pub results: Vec<AuthorVoiceMatch>,
    pub recording_stats: bool,
}

#[derive(Debug, Deserialize)]
pub struct ToneRandomQuery {
    pub tradition: Option<String>,
    pub country: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ToneSelectRequest {
    pub author_id: String,
    pub campaign_id: Option<String>,
    pub user_id: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ToneSelectResponse {
    pub recorded: bool,
    pub voice: AuthorVoice,
}

#[derive(Debug, Deserialize)]
pub struct ToneStatsQuery {
    pub limit: Option<i64>,
}

#[derive(Debug, Serialize)]
pub struct ToneStatRow {
    pub author_id: String,
    pub author_name: String,
    pub tradition: String,
    pub select_count: i64,
    pub last_selected_at: String,
}

#[derive(Debug, Serialize)]
pub struct ToneStatsResponse {
    pub recording_enabled: bool,
    pub top_tones: Vec<ToneStatRow>,
}

pub async fn search_tones_handler(
    State(state): State<ServerState>,
    Query(params): Query<ToneSearchQuery>,
) -> ApiResult<Json<ToneSearchResponse>> {
    let limit = params.limit.unwrap_or(15).clamp(1, 50);
    let results = search_voices(
        params.q.as_deref(),
        params.tradition.as_deref(),
        params.country.as_deref(),
        limit,
    );
    let recording = should_record_tone_stats();

    if recording {
        if let Some(pool) = state.db.clone() {
            let query_text = params.q.clone();
            let tradition = params.tradition.clone();
            tokio::spawn(async move {
                let id = Uuid::new_v4().to_string();
                let now = Utc::now().to_rfc3339();
                let _ = sqlx::query(
                    "INSERT INTO tone_usage_events (id, event_type, tradition, query_text, created_at)
                     VALUES (?1, 'search', ?2, ?3, ?4)",
                )
                .bind(id)
                .bind(tradition)
                .bind(query_text)
                .bind(now)
                .execute(&pool)
                .await;
            });
        }
    }

    Ok(Json(ToneSearchResponse {
        total_catalog: total_count(),
        count: results.len(),
        results,
        recording_stats: recording,
    }))
}

pub async fn list_traditions_handler() -> Json<Vec<TraditionSummary>> {
    Json(list_traditions())
}

pub async fn random_tone_handler(
    Query(params): Query<ToneRandomQuery>,
) -> ApiResult<Json<AuthorVoice>> {
    random_voice(params.tradition.as_deref(), params.country.as_deref())
        .map(Json)
        .ok_or_else(ApiError::not_found)
}

pub async fn get_tone_handler(Path(id): Path<String>) -> ApiResult<Json<AuthorVoice>> {
    get_by_id(&id)
        .map(Json)
        .ok_or_else(ApiError::not_found)
}

pub async fn select_tone_handler(
    State(state): State<ServerState>,
    Json(payload): Json<ToneSelectRequest>,
) -> ApiResult<Json<ToneSelectResponse>> {
    let voice = get_by_id(&payload.author_id)
        .ok_or_else(ApiError::not_found)?;

    let mut recorded = false;
    if should_record_tone_stats() {
        if let Some(pool) = state.db.as_ref() {
            let now = Utc::now().to_rfc3339();
            let event_id = Uuid::new_v4().to_string();

            let ev_res = sqlx::query(
                "INSERT INTO tone_usage_events
                 (id, event_type, author_id, author_name, tradition, campaign_id, user_id, created_at)
                 VALUES (?1, 'select', ?2, ?3, ?4, ?5, ?6, ?7)",
            )
            .bind(&event_id)
            .bind(&voice.id)
            .bind(&voice.name)
            .bind(&voice.tradition)
            .bind(&payload.campaign_id)
            .bind(&payload.user_id)
            .bind(&now)
            .execute(pool)
            .await;

            let st_res = sqlx::query(
                "INSERT INTO tone_usage_stats (author_id, author_name, tradition, select_count, last_selected_at)
                 VALUES (?1, ?2, ?3, 1, ?4)
                 ON CONFLICT(author_id) DO UPDATE SET
                   select_count = select_count + 1,
                   last_selected_at = excluded.last_selected_at",
            )
            .bind(&voice.id)
            .bind(&voice.name)
            .bind(&voice.tradition)
            .bind(&now)
            .execute(pool)
            .await;

            recorded = ev_res.is_ok() && st_res.is_ok();
        }
    }

    Ok(Json(ToneSelectResponse { recorded, voice }))
}

pub async fn tone_stats_handler(
    State(state): State<ServerState>,
    Query(params): Query<ToneStatsQuery>,
) -> ApiResult<Json<ToneStatsResponse>> {
    let limit = params.limit.unwrap_or(20).clamp(1, 100);
    let recording_enabled = should_record_tone_stats();
    let mut top_tones = Vec::new();

    if let Some(pool) = state.db.as_ref() {
        let rows = sqlx::query(
            "SELECT author_id, author_name, tradition, select_count, last_selected_at
             FROM tone_usage_stats
             ORDER BY select_count DESC, last_selected_at DESC
             LIMIT ?1",
        )
        .bind(limit)
        .fetch_all(pool)
        .await
        .unwrap_or_default();

        for row in rows {
            top_tones.push(ToneStatRow {
                author_id: row.get("author_id"),
                author_name: row.get("author_name"),
                tradition: row.get("tradition"),
                select_count: row.get("select_count"),
                last_selected_at: row.get("last_selected_at"),
            });
        }
    }

    Ok(Json(ToneStatsResponse {
        recording_enabled,
        top_tones,
    }))
}

pub fn tones_router() -> Router<ServerState> {
    Router::new()
        .route("/api/tones/search", get(search_tones_handler))
        .route("/api/tones/traditions", get(list_traditions_handler))
        .route("/api/tones/random", get(random_tone_handler))
        .route("/api/tones/stats", get(tone_stats_handler))
        .route("/api/tones/select", post(select_tone_handler))
        .route("/api/tones/{id}", get(get_tone_handler))
}
