use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock, Mutex};
use axum::http::HeaderMap;

use crate::auth::UserStore;
use crate::llm::{EnvironmentAgent, NarrativeOrchestrator, SkeletonAgent};
use crate::state::CampaignState;

#[derive(Clone)]
pub struct ServerState {
    pub rooms: Arc<RwLock<HashMap<String, Arc<RwLock<CampaignState>>>>>, // room_code -> CampaignState
    pub campaigns: Arc<RwLock<HashMap<String, Arc<RwLock<CampaignState>>>>>, // campaign_id -> CampaignState
    pub channels: Arc<RwLock<HashMap<String, broadcast::Sender<String>>>>, // room_code -> broadcast::Sender
    pub turn_locks: Arc<RwLock<HashMap<String, Arc<Mutex<()>>>>>, // campaign_id/room_code -> Mutex<()>
    pub skeleton_agent: Arc<SkeletonAgent>,
    pub environment_agent: Arc<EnvironmentAgent>,
    pub orchestrator: Arc<NarrativeOrchestrator>,
    pub user_store: Arc<UserStore>,
    pub db: Option<sqlx::SqlitePool>,
}

pub fn extract_bearer_token(headers: &HeaderMap) -> Option<String> {
    headers
        .get("authorization")
        .and_then(|val| val.to_str().ok())
        .and_then(|auth| {
            let trimmed = auth.trim();
            let token = trimmed
                .strip_prefix("Bearer ")
                .or_else(|| trimmed.strip_prefix("bearer "))?
                .trim();
            if token.is_empty() {
                None
            } else {
                Some(token.to_string())
            }
        })
}

/// Helper para obter ou criar Mutex assíncrono de turno por campanha
pub async fn get_turn_lock(state: &ServerState, campaign_id: &str) -> Arc<Mutex<()>> {
    let mut locks = state.turn_locks.write().await;
    locks
        .entry(campaign_id.to_string())
        .or_insert_with(|| Arc::new(Mutex::new(())))
        .clone()
}

/// Publica um evento da sala tanto no canal WebSocket local quanto no Firebase RTDB (se configurado).
pub async fn broadcast_room_event(
    state: &ServerState,
    room_code: &str,
    payload: &serde_json::Value,
) {
    let serialized = payload.to_string();
    {
        let channels = state.channels.read().await;
        if let Some(tx) = channels.get(room_code) {
            let _ = tx.send(serialized);
        }
    }
    let fb = crate::firebase::FirebaseClient::global();
    if fb.config.is_rtdb_enabled() {
        let fb_clone = fb.clone();
        let path = format!("rooms/{}/latest_event", room_code);
        let payload_clone = payload.clone();
        tokio::spawn(async move {
            if let Err(e) = fb_clone.rtdb_put(&path, &payload_clone).await {
                eprintln!("[FIREBASE RTDB] Erro ao publicar evento em {}: {}", path, e);
            }
        });
    }
}
