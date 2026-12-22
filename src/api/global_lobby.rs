use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, OnceLock};

use axum::{
    extract::{Path as AxumPath, Query, State},
    http::StatusCode,
    routing::{delete, get, post},
    Json, Router,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::SqlitePool;
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::api::middleware::AuthUser;
use crate::api::state::ServerState;
use crate::billing::{
    commit_reservation, get_wallet_balance, ledger::LedgerError, refund_reservation,
    refund_vaquinha_tokens, reserve_tokens,
};

const DEFAULT_STORAGE_PATH: &str = "data/global_lobby.json";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ListingType {
    HostTable,
    GuestLfg,
    Vaquinha,
}

impl ListingType {
    pub fn from_str_opt(raw: &str) -> Option<Self> {
        match raw.trim().to_lowercase().as_str() {
            "host_table" => Some(Self::HostTable),
            "guest_lfg" => Some(Self::GuestLfg),
            "vaquinha" => Some(Self::Vaquinha),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct LobbyParticipant {
    pub user_id: String,
    pub name: String,
    pub joined_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct VaquinhaContribution {
    pub user_id: String,
    pub name: String,
    pub tokens: i64,
    #[serde(default)]
    pub starter_spent: i64,
    #[serde(default)]
    pub sub_spent: i64,
    #[serde(default)]
    pub pack_spent: i64,
    #[serde(default)]
    pub contrib_seq: u64,
    pub contributed_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalLobbyListing {
    pub id: String,
    #[serde(rename = "type")]
    pub listing_type: ListingType,
    pub owner_id: String,
    pub owner_name: String,
    pub title: String,
    pub description: String,
    pub style: String,    // "roleplay" | "balanced" | "combat"
    pub language: String, // "pt" | "en" | "es" | ...
    pub max_players: usize,
    pub babel_enabled: bool,
    pub participants: Vec<LobbyParticipant>,
    pub target_tokens: i64,
    pub collected_tokens: i64,
    pub contributions: Vec<VaquinhaContribution>,
    #[serde(default)]
    pub next_contrib_seq: u64,
    pub funded: bool,
    pub campaign_started: bool,
    #[serde(default)]
    pub campaign_id: Option<String>,
    pub status: String, // "open" | "funded" | "started" | "cancelled"
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct ListingsQuery {
    #[serde(rename = "type")]
    pub listing_type: Option<String>,
    pub language: Option<String>,
    pub style: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateListingRequest {
    #[serde(rename = "type")]
    pub listing_type: ListingType,
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default = "default_style")]
    pub style: String,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default = "default_max_players")]
    pub max_players: usize,
    #[serde(default)]
    pub babel_enabled: bool,
    #[serde(default)]
    pub target_tokens: i64,
}

#[derive(Debug, Deserialize)]
pub struct ContributeRequest {
    pub tokens: i64,
}

#[derive(Debug, Deserialize, Default)]
pub struct StartListingRequest {
    #[serde(default)]
    pub campaign_id: Option<String>,
}

fn default_style() -> String {
    "balanced".to_string()
}

fn default_language() -> String {
    "pt".to_string()
}

fn default_max_players() -> usize {
    4
}

fn normalize_style(style: &str) -> Result<String, &'static str> {
    match style.trim().to_lowercase().as_str() {
        "roleplay" => Ok("roleplay".to_string()),
        "balanced" => Ok("balanced".to_string()),
        "combat" => Ok("combat".to_string()),
        _ => Err("Invalid style. Allowed values: roleplay, balanced, combat"),
    }
}

fn normalize_language(lang: &str) -> String {
    let clean = lang.trim().to_lowercase();
    if clean.is_empty() {
        "pt".to_string()
    } else {
        clean.chars().take(8).collect()
    }
}

#[derive(Debug)]
pub struct GlobalLobbyStore {
    storage_path: PathBuf,
    listings: RwLock<Vec<GlobalLobbyListing>>,
}

impl GlobalLobbyStore {
    pub fn with_path<P: Into<PathBuf>>(path: P) -> Self {
        let storage_path = path.into();
        let initial = Self::load_from_disk(&storage_path);
        Self {
            storage_path,
            listings: RwLock::new(initial),
        }
    }

    fn load_from_disk(path: &Path) -> Vec<GlobalLobbyListing> {
        match fs::read_to_string(path) {
            Ok(raw) => serde_json::from_str::<Vec<GlobalLobbyListing>>(&raw).unwrap_or_default(),
            Err(_) => Vec::new(),
        }
    }

    async fn persist_snapshot_async(&self, items: Vec<GlobalLobbyListing>) -> Result<(), String> {
        let rtdb_payload = serde_json::to_value(&items).ok();
        let storage_path = self.storage_path.clone();
        tokio::task::spawn_blocking(move || {
            if let Some(parent) = storage_path.parent() {
                if !parent.as_os_str().is_empty() {
                    fs::create_dir_all(parent)
                        .map_err(|e| format!("Failed to create global lobby directory: {e}"))?;
                }
            }
            let payload = serde_json::to_string_pretty(&items)
                .map_err(|e| format!("Failed to serialize global lobby listings: {e}"))?;
            let tmp_name = format!(
                "{}.{}.{}.tmp",
                storage_path
                    .file_name()
                    .and_then(|s| s.to_str())
                    .unwrap_or("global_lobby.json"),
                std::process::id(),
                Uuid::new_v4()
            );
            let tmp_path = storage_path.with_file_name(tmp_name);
            fs::write(&tmp_path, &payload)
                .map_err(|e| format!("Failed to write temp global lobby file: {e}"))?;
            fs::rename(&tmp_path, &storage_path)
                .map_err(|e| format!("Failed to replace global lobby file: {e}"))?;
            Ok::<(), String>(())
        })
        .await
        .map_err(|e| format!("Persist task join error: {e}"))??;

        let fb = crate::firebase::FirebaseClient::global();
        if fb.config.is_rtdb_enabled() {
            if let Some(val) = rtdb_payload {
                if let Err(err) = fb.rtdb_put("global_lobby/listings", &val).await {
                    eprintln!(">>> [LOBBY:RTDB] Falha ao sincronizar global_lobby no RTDB: {err}");
                }
            }
        }
        Ok(())
    }

    pub async fn hydrate_from_rtdb(&self) {
        let fb = crate::firebase::FirebaseClient::global();
        if !fb.config.is_rtdb_enabled() {
            return;
        }
        match fb.rtdb_get("global_lobby/listings").await {
            Ok(Some(val)) => {
                if let Ok(items) = serde_json::from_value::<Vec<GlobalLobbyListing>>(val) {
                    let count = items.len();
                    let mut guard = self.listings.write().await;
                    *guard = items;
                    println!(">>> [LOBBY:RTDB] {count} anúncio(s) do Lobby Global restaurado(s) do RTDB.");
                }
            }
            Ok(None) => {}
            Err(err) => {
                eprintln!(">>> [LOBBY:RTDB] Erro ao hidratar global_lobby: {err}");
            }
        }
    }

    pub async fn list_filtered(
        &self,
        listing_type: Option<ListingType>,
        language: Option<&str>,
        style: Option<&str>,
    ) -> (Vec<GlobalLobbyListing>, (usize, usize, usize)) {
        let guard = self.listings.read().await;
        let mut host_count = 0usize;
        let mut guest_count = 0usize;
        let mut vaquinha_count = 0usize;

        for item in guard.iter() {
            if item.status == "cancelled" {
                continue;
            }
            match item.listing_type {
                ListingType::HostTable => host_count += 1,
                ListingType::GuestLfg => guest_count += 1,
                ListingType::Vaquinha => vaquinha_count += 1,
            }
        }

        let lang_filter = language
            .map(|l| l.trim().to_lowercase())
            .filter(|l| !l.is_empty());
        let style_filter = style
            .map(|s| s.trim().to_lowercase())
            .filter(|s| !s.is_empty());

        let mut filtered: Vec<GlobalLobbyListing> = guard
            .iter()
            .filter(|item| item.status != "cancelled")
            .filter(|item| listing_type.map_or(true, |t| item.listing_type == t))
            .filter(|item| {
                lang_filter
                    .as_ref()
                    .map_or(true, |lf| item.language.to_lowercase() == *lf)
            })
            .filter(|item| {
                style_filter
                    .as_ref()
                    .map_or(true, |sf| item.style.to_lowercase() == *sf)
            })
            .cloned()
            .collect();

        filtered.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        (filtered, (host_count, guest_count, vaquinha_count))
    }

    pub async fn create_listing(
        &self,
        owner_id: String,
        owner_name: String,
        req: CreateListingRequest,
    ) -> Result<GlobalLobbyListing, (StatusCode, String)> {
        let title = req.title.trim().to_string();
        let title_chars = title.chars().count();
        if title.is_empty() || title_chars > 140 {
            return Err((
                StatusCode::BAD_REQUEST,
                "Title must be between 1 and 140 characters".to_string(),
            ));
        }

        let style = normalize_style(&req.style)
            .map_err(|msg| (StatusCode::BAD_REQUEST, msg.to_string()))?;
        let language = normalize_language(&req.language);
        let max_players = req.max_players.clamp(1, 10);

        let target_tokens = match req.listing_type {
            ListingType::Vaquinha => {
                if req.target_tokens <= 0 || req.target_tokens > 10_000 {
                    return Err((
                        StatusCode::BAD_REQUEST,
                        "Vaquinha target_tokens must be between 1 and 10000".to_string(),
                    ));
                }
                req.target_tokens
            }
            ListingType::HostTable | ListingType::GuestLfg => 0,
        };

        let now = Utc::now().to_rfc3339();
        let listing = GlobalLobbyListing {
            id: Uuid::new_v4().to_string(),
            listing_type: req.listing_type,
            owner_id: owner_id.clone(),
            owner_name: owner_name.clone(),
            title,
            description: req.description.trim().chars().take(1000).collect(),
            style,
            language,
            max_players,
            babel_enabled: req.babel_enabled,
            participants: vec![LobbyParticipant {
                user_id: owner_id,
                name: owner_name,
                joined_at: now.clone(),
            }],
            target_tokens,
            collected_tokens: 0,
            contributions: Vec::new(),
            next_contrib_seq: 1,
            funded: false,
            campaign_started: false,
            campaign_id: None,
            status: "open".to_string(),
            created_at: now.clone(),
            updated_at: now,
        };

        let snapshot = {
            let mut guard = self.listings.write().await;
            guard.push(listing.clone());
            guard.clone()
        };
        if let Err(err) = self.persist_snapshot_async(snapshot).await {
            let mut guard = self.listings.write().await;
            guard.retain(|l| l.id != listing.id);
            return Err((StatusCode::INTERNAL_SERVER_ERROR, err));
        }
        Ok(listing)
    }

    pub async fn join_listing(
        &self,
        listing_id: &str,
        user_id: &str,
        user_name: &str,
    ) -> Result<GlobalLobbyListing, (StatusCode, String)> {
        let (updated, snapshot, rollback_prev) = {
            let mut guard = self.listings.write().await;
            let Some(listing) =
                guard.iter_mut().find(|l| l.id == listing_id && l.status != "cancelled")
            else {
                return Err((StatusCode::NOT_FOUND, "Listing not found".to_string()));
            };

            if listing.participants.iter().any(|p| p.user_id == user_id) {
                return Ok(listing.clone());
            }

            if listing.participants.len() >= listing.max_players {
                return Err((
                    StatusCode::CONFLICT,
                    "This listing has reached max_players capacity".to_string(),
                ));
            }

            let prev = listing.clone();
            let now = Utc::now().to_rfc3339();
            listing.participants.push(LobbyParticipant {
                user_id: user_id.to_string(),
                name: user_name.to_string(),
                joined_at: now.clone(),
            });
            listing.updated_at = now;
            (listing.clone(), guard.clone(), prev)
        };

        if let Err(err) = self.persist_snapshot_async(snapshot).await {
            let mut guard = self.listings.write().await;
            if let Some(item) = guard.iter_mut().find(|l| l.id == listing_id) {
                *item = rollback_prev;
            }
            return Err((StatusCode::INTERNAL_SERVER_ERROR, err));
        }

        Ok(updated)
    }

    pub async fn contribute_vaquinha(
        &self,
        pool: &SqlitePool,
        listing_id: &str,
        user_id: &str,
        user_name: &str,
        tokens: i64,
    ) -> Result<(GlobalLobbyListing, i64), (StatusCode, String)> {
        if tokens <= 0 || tokens > 10_000 {
            return Err((
                StatusCode::BAD_REQUEST,
                "Contribution tokens must be between 1 and 10000".to_string(),
            ));
        }

        // Pre-validate listing state & prevent overfunding before touching user tokens
        {
            let guard = self.listings.read().await;
            let Some(listing) =
                guard.iter().find(|l| l.id == listing_id && l.status != "cancelled")
            else {
                return Err((StatusCode::NOT_FOUND, "Listing not found".to_string()));
            };
            if listing.listing_type != ListingType::Vaquinha {
                return Err((
                    StatusCode::BAD_REQUEST,
                    "Only vaquinha listings accept token contributions".to_string(),
                ));
            }
            if listing.campaign_started {
                return Err((
                    StatusCode::CONFLICT,
                    "Campaign for this vaquinha has already started".to_string(),
                ));
            }
            if listing.funded || listing.collected_tokens >= listing.target_tokens {
                return Err((
                    StatusCode::CONFLICT,
                    "This vaquinha is already fully funded".to_string(),
                ));
            }
            let remaining = (listing.target_tokens - listing.collected_tokens).max(0);
            if tokens > remaining {
                return Err((
                    StatusCode::BAD_REQUEST,
                    format!("Contribution exceeds target: only {remaining} tokens remaining"),
                ));
            }
        }

        // Reserve tokens atomically from user's real wallet
        let reservation = reserve_tokens(pool, user_id, tokens, "vaquinha_contribute")
            .await
            .map_err(|e| match e {
                LedgerError::InsufficientTokens { required, available } => (
                    StatusCode::PAYMENT_REQUIRED,
                    format!(
                        "Insufficient Mission Tokens: required {required}, available {available}"
                    ),
                ),
                other => (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("Ledger error: {other:?}"),
                ),
            })?;

        let s_spent = -reservation.starter_delta;
        let sub_spent = -reservation.sub_delta;
        let p_spent = -reservation.pack_delta;

        // Re-validate state under write lock before committing reservation
        let (updated, snapshot, rollback_prev, contrib_seq) = {
            let mut guard = self.listings.write().await;
            let Some(listing) = guard
                .iter_mut()
                .find(|l| l.id == listing_id && l.status != "cancelled" && !l.campaign_started)
            else {
                drop(guard);
                let _ = refund_reservation(pool, &reservation.reservation_id).await;
                return Err((
                    StatusCode::CONFLICT,
                    "Vaquinha is no longer open for contributions".to_string(),
                ));
            };

            let remaining = (listing.target_tokens - listing.collected_tokens).max(0);
            if listing.funded || remaining == 0 || tokens > remaining {
                drop(guard);
                let _ = refund_reservation(pool, &reservation.reservation_id).await;
                return Err((
                    StatusCode::CONFLICT,
                    format!("Vaquinha cannot accept {tokens} tokens (remaining: {remaining})"),
                ));
            }

            let Some(new_collected) = listing.collected_tokens.checked_add(tokens) else {
                drop(guard);
                let _ = refund_reservation(pool, &reservation.reservation_id).await;
                return Err((StatusCode::BAD_REQUEST, "Token overflow".to_string()));
            };

            if let Err(err) = commit_reservation(pool, &reservation.reservation_id).await {
                drop(guard);
                let _ = refund_reservation(pool, &reservation.reservation_id).await;
                return Err((
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("Failed to commit token reservation: {err:?}"),
                ));
            }

            let prev = listing.clone();
            let now = Utc::now().to_rfc3339();
            let seq = listing.next_contrib_seq.max(1);
            listing.next_contrib_seq = seq.saturating_add(1);

            if let Some(existing) = listing
                .contributions
                .iter_mut()
                .find(|c| c.user_id == user_id)
            {
                existing.tokens = existing.tokens.saturating_add(tokens);
                existing.starter_spent = existing.starter_spent.saturating_add(s_spent);
                existing.sub_spent = existing.sub_spent.saturating_add(sub_spent);
                existing.pack_spent = existing.pack_spent.saturating_add(p_spent);
                existing.contrib_seq = seq;
                existing.contributed_at = now.clone();
            } else {
                listing.contributions.push(VaquinhaContribution {
                    user_id: user_id.to_string(),
                    name: user_name.to_string(),
                    tokens,
                    starter_spent: s_spent,
                    sub_spent: sub_spent,
                    pack_spent: p_spent,
                    contrib_seq: seq,
                    contributed_at: now.clone(),
                });
            }

            if !listing.participants.iter().any(|p| p.user_id == user_id)
                && listing.participants.len() < listing.max_players
            {
                listing.participants.push(LobbyParticipant {
                    user_id: user_id.to_string(),
                    name: user_name.to_string(),
                    joined_at: now.clone(),
                });
            }

            listing.collected_tokens = new_collected;
            listing.funded = listing.collected_tokens >= listing.target_tokens;
            if listing.funded {
                listing.status = "funded".to_string();
            }
            listing.updated_at = now;
            (listing.clone(), guard.clone(), prev, seq)
        };

        if let Err(err) = self.persist_snapshot_async(snapshot).await {
            // Rollback memory & execute compensating refund so user never loses tokens
            {
                let mut guard = self.listings.write().await;
                if let Some(item) = guard.iter_mut().find(|l| l.id == listing_id) {
                    *item = rollback_prev;
                }
            }
            let comp_key = format!("vaquinha_persist_rollback_{listing_id}_{user_id}_{contrib_seq}");
            let _ = refund_vaquinha_tokens(
                pool,
                user_id,
                s_spent,
                sub_spent,
                p_spent,
                &comp_key,
                "vaquinha_persist_rollback",
            )
            .await;
            return Err((StatusCode::INTERNAL_SERVER_ERROR, err));
        }

        let balance = get_wallet_balance(pool, user_id)
            .await
            .map(|b| b.total())
            .unwrap_or(0);

        Ok((updated, balance))
    }

    pub async fn leave_listing(
        &self,
        pool: Option<&SqlitePool>,
        listing_id: &str,
        user_id: &str,
    ) -> Result<(GlobalLobbyListing, i64), (StatusCode, String)> {
        // Phase 1: Inspect and extract refundable contribution without deleting yet
        let (is_vaquinha, campaign_started, contrib_opt, _is_participant) = {
            let guard = self.listings.read().await;
            let Some(listing) =
                guard.iter().find(|l| l.id == listing_id && l.status != "cancelled")
            else {
                return Err((StatusCode::NOT_FOUND, "Listing not found".to_string()));
            };
            let is_part = listing.participants.iter().any(|p| p.user_id == user_id);
            let contrib = listing
                .contributions
                .iter()
                .find(|c| c.user_id == user_id)
                .cloned();
            if !is_part && contrib.is_none() {
                return Err((
                    StatusCode::BAD_REQUEST,
                    "User is not part of this listing".to_string(),
                ));
            }
            (
                listing.listing_type == ListingType::Vaquinha,
                listing.campaign_started,
                contrib,
                is_part,
            )
        };

        let mut refund_amount = 0i64;
        if is_vaquinha && !campaign_started {
            if let Some(contrib) = contrib_opt {
                let Some(db_pool) = pool else {
                    return Err((
                        StatusCode::SERVICE_UNAVAILABLE,
                        "Database pool not initialized for vaquinha refund".to_string(),
                    ));
                };
                // Execute exact-bucket refund with deterministic key BEFORE mutating state
                let (s_ret, sub_ret, p_ret) =
                    normalize_refund_buckets(&contrib);
                let idempotency_key = format!(
                    "vaquinha_leave_refund_{}_{}_{}",
                    listing_id, user_id, contrib.contrib_seq
                );
                refund_vaquinha_tokens(
                    db_pool,
                    user_id,
                    s_ret,
                    sub_ret,
                    p_ret,
                    &idempotency_key,
                    "vaquinha_leave_refund",
                )
                .await
                .map_err(|e| {
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        format!("Failed to refund vaquinha tokens: {e:?}"),
                    )
                })?;
                refund_amount = s_ret + sub_ret + p_ret;
            }
        } else if is_vaquinha && campaign_started && contrib_opt.is_some() {
            return Err((
                StatusCode::CONFLICT,
                "Campaign already started; cannot refund or leave contribution".to_string(),
            ));
        }

        // Phase 2: Mutate memory and persist
        let (updated, snapshot) = {
            let mut guard = self.listings.write().await;
            let Some(listing) =
                guard.iter_mut().find(|l| l.id == listing_id && l.status != "cancelled")
            else {
                return Err((StatusCode::NOT_FOUND, "Listing not found".to_string()));
            };

            if listing.listing_type == ListingType::Vaquinha && !listing.campaign_started {
                if let Some(pos) = listing.contributions.iter().position(|c| c.user_id == user_id) {
                    let removed = listing.contributions.remove(pos);
                    listing.collected_tokens =
                        (listing.collected_tokens - removed.tokens).max(0);
                    listing.funded = listing.collected_tokens >= listing.target_tokens;
                    listing.status = if listing.funded {
                        "funded".to_string()
                    } else {
                        "open".to_string()
                    };
                }
            }

            listing.participants.retain(|p| p.user_id != user_id);
            listing.updated_at = Utc::now().to_rfc3339();
            (listing.clone(), guard.clone())
        };

        self.persist_snapshot_async(snapshot)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;

        Ok((updated, refund_amount))
    }

    pub async fn start_listing(
        &self,
        listing_id: &str,
        requester_id: &str,
        requester_role: &str,
        campaign_id: Option<String>,
    ) -> Result<GlobalLobbyListing, (StatusCode, String)> {
        let (updated, snapshot, rollback_prev) = {
            let mut guard = self.listings.write().await;
            let Some(listing) =
                guard.iter_mut().find(|l| l.id == listing_id && l.status != "cancelled")
            else {
                return Err((StatusCode::NOT_FOUND, "Listing not found".to_string()));
            };

            if listing.owner_id != requester_id && requester_role != "admin" {
                return Err((
                    StatusCode::FORBIDDEN,
                    "Only the listing owner can start this campaign".to_string(),
                ));
            }

            if listing.listing_type == ListingType::Vaquinha && !listing.funded {
                return Err((
                    StatusCode::CONFLICT,
                    "Vaquinha must reach target_tokens before starting".to_string(),
                ));
            }

            if listing.campaign_started {
                return Ok(listing.clone());
            }

            let prev = listing.clone();
            listing.campaign_started = true;
            listing.status = "started".to_string();
            if let Some(cid) = campaign_id.filter(|c| !c.trim().is_empty()) {
                listing.campaign_id = Some(cid);
            }
            listing.updated_at = Utc::now().to_rfc3339();
            (listing.clone(), guard.clone(), prev)
        };

        if let Err(err) = self.persist_snapshot_async(snapshot).await {
            let mut guard = self.listings.write().await;
            if let Some(item) = guard.iter_mut().find(|l| l.id == listing_id) {
                *item = rollback_prev;
            }
            return Err((StatusCode::INTERNAL_SERVER_ERROR, err));
        }

        Ok(updated)
    }

    pub async fn delete_listing(
        &self,
        pool: Option<&SqlitePool>,
        listing_id: &str,
        requester_id: &str,
        requester_role: &str,
    ) -> Result<(usize, i64), (StatusCode, String)> {
        // Phase 1: Validate ownership & snapshot contributions BEFORE removing listing
        let (needs_refund, contributions_to_refund) = {
            let guard = self.listings.read().await;
            let Some(listing) = guard.iter().find(|l| l.id == listing_id) else {
                return Err((StatusCode::NOT_FOUND, "Listing not found".to_string()));
            };
            let is_owner = listing.owner_id == requester_id;
            let is_admin = requester_role == "admin";
            if !is_owner && !is_admin {
                return Err((
                    StatusCode::FORBIDDEN,
                    "Only the listing owner can cancel/delete this listing".to_string(),
                ));
            }
            let needs = listing.listing_type == ListingType::Vaquinha
                && !listing.campaign_started
                && !listing.contributions.is_empty();
            if needs && pool.is_none() {
                return Err((
                    StatusCode::SERVICE_UNAVAILABLE,
                    "Database pool not initialized for vaquinha refunds".to_string(),
                ));
            }
            (needs, listing.contributions.clone())
        };

        // Phase 2: Execute all refunds in SQLite FIRST; if any fails, abort without dropping remaining contributions
        let mut refunded_contributors = 0usize;
        let mut total_refunded_tokens = 0i64;
        if needs_refund {
            if let Some(db_pool) = pool {
                for contrib in &contributions_to_refund {
                    let (s_ret, sub_ret, p_ret) = normalize_refund_buckets(contrib);
                    let amt = s_ret + sub_ret + p_ret;
                    if amt <= 0 {
                        continue;
                    }
                    let idempotency_key = format!(
                        "vaquinha_cancel_refund_{}_{}_{}",
                        listing_id, contrib.user_id, contrib.contrib_seq
                    );
                    if let Err(err) = refund_vaquinha_tokens(
                        db_pool,
                        &contrib.user_id,
                        s_ret,
                        sub_ret,
                        p_ret,
                        &idempotency_key,
                        "vaquinha_cancel_refund",
                    )
                    .await
                    {
                        return Err((
                            StatusCode::INTERNAL_SERVER_ERROR,
                            format!("Failed to refund contributor {}: {err:?}", contrib.user_id),
                        ));
                    }
                    // Mark already-refunded contributor removed in case a later contributor fails
                    {
                        let mut guard = self.listings.write().await;
                        if let Some(item) = guard.iter_mut().find(|l| l.id == listing_id) {
                            item.contributions.retain(|c| c.user_id != contrib.user_id);
                            item.collected_tokens =
                                (item.collected_tokens - contrib.tokens).max(0);
                        }
                    }
                    refunded_contributors += 1;
                    total_refunded_tokens += amt;
                }
            }
        }

        // Phase 3: Remove listing and persist
        let snapshot = {
            let mut guard = self.listings.write().await;
            guard.retain(|l| l.id != listing_id);
            guard.clone()
        };
        self.persist_snapshot_async(snapshot)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;

        Ok((refunded_contributors, total_refunded_tokens))
    }
}

fn normalize_refund_buckets(c: &VaquinhaContribution) -> (i64, i64, i64) {
    let tracked = c.starter_spent + c.sub_spent + c.pack_spent;
    if tracked == c.tokens && c.tokens > 0 {
        (c.starter_spent, c.sub_spent, c.pack_spent)
    } else {
        // Legacy fallback if contribution lacked split fields
        (0, 0, c.tokens.max(0))
    }
}

fn global_store() -> &'static Arc<GlobalLobbyStore> {
    static STORE: OnceLock<Arc<GlobalLobbyStore>> = OnceLock::new();
    STORE.get_or_init(|| Arc::new(GlobalLobbyStore::with_path(DEFAULT_STORAGE_PATH)))
}

pub async fn hydrate_global_lobby_from_rtdb() {
    global_store().hydrate_from_rtdb().await;
}

async fn resolve_user_name(state: &ServerState, user_id: &str) -> String {
    if let Some(u) = state.user_store.get_user_by_id(user_id).await {
        if !u.name.trim().is_empty() {
            return u.name;
        }
    }
    format!("Adventurer-{}", &user_id.chars().take(6).collect::<String>())
}

pub async fn get_listings(Query(query): Query<ListingsQuery>) -> (StatusCode, Json<Value>) {
    let parsed_type = match query.listing_type.as_deref() {
        Some(raw) if !raw.trim().is_empty() => match ListingType::from_str_opt(raw) {
            Some(t) => Some(t),
            None => {
                return (
                    StatusCode::BAD_REQUEST,
                    Json(json!({
                        "status": "error",
                        "message": "Invalid type filter. Expected: host_table, guest_lfg, or vaquinha"
                    })),
                )
            }
        },
        _ => None,
    };

    let (listings, (host_count, guest_count, vaquinha_count)) = global_store()
        .list_filtered(
            parsed_type,
            query.language.as_deref(),
            query.style.as_deref(),
        )
        .await;

    (
        StatusCode::OK,
        Json(json!({
            "listings": listings,
            "counts": {
                "host_table": host_count,
                "guest_lfg": guest_count,
                "vaquinha": vaquinha_count,
                "total": host_count + guest_count + vaquinha_count
            }
        })),
    )
}

pub async fn create_listing(
    State(state): State<ServerState>,
    auth: AuthUser,
    Json(req): Json<CreateListingRequest>,
) -> (StatusCode, Json<Value>) {
    let owner_name = resolve_user_name(&state, &auth.user_id).await;
    match global_store()
        .create_listing(auth.user_id, owner_name, req)
        .await
    {
        Ok(listing) => (StatusCode::CREATED, Json(json!({ "listing": listing }))),
        Err((status, message)) => (status, Json(json!({ "status": "error", "message": message }))),
    }
}

pub async fn join_listing(
    State(state): State<ServerState>,
    auth: AuthUser,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    let user_name = resolve_user_name(&state, &auth.user_id).await;
    match global_store()
        .join_listing(&id, &auth.user_id, &user_name)
        .await
    {
        Ok(listing) => (StatusCode::OK, Json(json!({ "listing": listing }))),
        Err((status, message)) => (status, Json(json!({ "status": "error", "message": message }))),
    }
}

pub async fn contribute_listing(
    State(state): State<ServerState>,
    auth: AuthUser,
    AxumPath(id): AxumPath<String>,
    Json(req): Json<ContributeRequest>,
) -> (StatusCode, Json<Value>) {
    let Some(pool) = &state.db else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Database pool not initialized" })),
        );
    };

    let user_name = resolve_user_name(&state, &auth.user_id).await;
    match global_store()
        .contribute_vaquinha(pool, &id, &auth.user_id, &user_name, req.tokens)
        .await
    {
        Ok((listing, balance_remaining)) => (
            StatusCode::OK,
            Json(json!({
                "listing": listing,
                "balance_remaining": balance_remaining
            })),
        ),
        Err((status, message)) => (status, Json(json!({ "status": "error", "message": message }))),
    }
}

pub async fn leave_listing(
    State(state): State<ServerState>,
    auth: AuthUser,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    match global_store()
        .leave_listing(state.db.as_ref(), &id, &auth.user_id)
        .await
    {
        Ok((listing, refunded_tokens)) => (
            StatusCode::OK,
            Json(json!({
                "listing": listing,
                "refunded_tokens": refunded_tokens
            })),
        ),
        Err((status, message)) => (status, Json(json!({ "status": "error", "message": message }))),
    }
}

pub async fn start_listing(
    auth: AuthUser,
    AxumPath(id): AxumPath<String>,
    req: Option<Json<StartListingRequest>>,
) -> (StatusCode, Json<Value>) {
    let campaign_id = req.and_then(|r| r.0.campaign_id);
    match global_store()
        .start_listing(&id, &auth.user_id, &auth.role, campaign_id)
        .await
    {
        Ok(listing) => (StatusCode::OK, Json(json!({ "listing": listing }))),
        Err((status, message)) => (status, Json(json!({ "status": "error", "message": message }))),
    }
}

pub async fn delete_listing(
    State(state): State<ServerState>,
    auth: AuthUser,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    match global_store()
        .delete_listing(state.db.as_ref(), &id, &auth.user_id, &auth.role)
        .await
    {
        Ok((refunded_contributors, total_refunded_tokens)) => (
            StatusCode::OK,
            Json(json!({
                "status": "ok",
                "deleted_id": id,
                "refunded_contributors": refunded_contributors,
                "total_refunded_tokens": total_refunded_tokens
            })),
        ),
        Err((status, message)) => (status, Json(json!({ "status": "error", "message": message }))),
    }
}

pub fn global_lobby_router() -> Router<ServerState> {
    Router::new()
        .route(
            "/api/global-lobby/listings",
            get(get_listings).post(create_listing),
        )
        .route("/api/global-lobby/listings/{id}/join", post(join_listing))
        .route(
            "/api/global-lobby/listings/{id}/contribute",
            post(contribute_listing),
        )
        .route("/api/global-lobby/listings/{id}/leave", post(leave_listing))
        .route("/api/global-lobby/listings/{id}/start", post(start_listing))
        .route("/api/global-lobby/listings/{id}", delete(delete_listing))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::billing::credit_pack;
    use crate::db::init_sqlite_pool;

    fn temp_store_path(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!(
            "rpg_global_lobby_test_{}_{}.json",
            name,
            Uuid::new_v4()
        ))
    }

    async fn seed_user(pool: &SqlitePool, user_id: &str, tokens: i64) {
        let now = Utc::now().to_rfc3339();
        let email = format!("{user_id}@test.local");
        sqlx::query(
            "INSERT INTO users (id, email, canonical_email, name, password_hash, role, plan, created_at)
             VALUES (?, ?, ?, ?, 'hash', 'player', 'free', ?)",
        )
        .bind(user_id)
        .bind(&email)
        .bind(&email)
        .bind(format!("User {user_id}"))
        .bind(&now)
        .execute(pool)
        .await
        .expect("insert user");

        if tokens > 0 {
            credit_pack(pool, user_id, tokens, &format!("seed_{user_id}"))
                .await
                .expect("seed tokens");
        }
    }

    #[tokio::test]
    async fn test_global_lobby_listings_crud_filter_and_utf8_title() {
        let path = temp_store_path("crud");
        let store = GlobalLobbyStore::with_path(&path);

        // 100 Japanese characters (= 300 UTF-8 bytes, <= 140 Unicode chars) must succeed
        let jp_title = "竜".repeat(100);
        let host = store
            .create_listing(
                "u_host".to_string(),
                "Elena".to_string(),
                CreateListingRequest {
                    listing_type: ListingType::HostTable,
                    title: jp_title,
                    description: "Weekly D&D 5e campaign".to_string(),
                    style: "roleplay".to_string(),
                    language: "ja".to_string(),
                    max_players: 4,
                    babel_enabled: true,
                    target_tokens: 0,
                },
            )
            .await
            .expect("create host_table with utf8 title");

        let _guest = store
            .create_listing(
                "u_guest".to_string(),
                "Lucas".to_string(),
                CreateListingRequest {
                    listing_type: ListingType::GuestLfg,
                    title: "Paladino procurando grupo".to_string(),
                    description: "Disponível à noite".to_string(),
                    style: "combat".to_string(),
                    language: "pt".to_string(),
                    max_players: 2,
                    babel_enabled: false,
                    target_tokens: 0,
                },
            )
            .await
            .expect("create guest_lfg");

        let (all, counts) = store.list_filtered(None, None, None).await;
        assert_eq!(all.len(), 2);
        assert_eq!(counts, (1, 1, 0));

        let joined = store
            .join_listing(&host.id, "u_p2", "Mateo")
            .await
            .expect("join host_table");
        assert_eq!(joined.participants.len(), 2);

        let reloaded = GlobalLobbyStore::with_path(&path);
        let (reloaded_all, _) = reloaded.list_filtered(None, None, None).await;
        assert_eq!(reloaded_all.len(), 2);

        let _ = fs::remove_file(&path);
    }

    #[tokio::test]
    async fn test_vaquinha_exact_bucket_refund_no_pack_purchase_pollution_and_start_lock() {
        let pool = init_sqlite_pool("sqlite::memory:").await.expect("sqlite");
        seed_user(&pool, "u_owner", 50).await;
        seed_user(&pool, "u_alice", 0).await;
        seed_user(&pool, "u_bob", 20).await;

        // Seed Alice with split buckets: 5 starter, 4 sub, 10 pack (total 19)
        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO token_wallets (user_id, starter_balance, sub_balance, pack_balance, updated_at)
             VALUES ('u_alice', 5, 4, 10, ?)
             ON CONFLICT(user_id) DO UPDATE SET starter_balance = 5, sub_balance = 4, pack_balance = 10",
        )
        .bind(&now)
        .execute(&pool)
        .await
        .expect("seed alice split wallet");

        let path = temp_store_path("vaquinha");
        let store = GlobalLobbyStore::with_path(&path);

        let vaq = store
            .create_listing(
                "u_owner".to_string(),
                "Mestre Kai".to_string(),
                CreateListingRequest {
                    listing_type: ListingType::Vaquinha,
                    title: "Campanha Comunitária de Ravnica".to_string(),
                    description: "Vamos dividir os Mission Tokens!".to_string(),
                    style: "balanced".to_string(),
                    language: "pt".to_string(),
                    max_players: 5,
                    babel_enabled: true,
                    target_tokens: 20,
                },
            )
            .await
            .expect("create vaquinha");

        // Alice contributes 12 -> drains 5 starter + 4 sub + 3 pack
        let (after_alice, alice_bal) = store
            .contribute_vaquinha(&pool, &vaq.id, "u_alice", "Alice", 12)
            .await
            .expect("alice contribute");
        assert_eq!(after_alice.collected_tokens, 12);
        assert_eq!(alice_bal, 7);

        // Overfunding (> remaining 8) must be rejected cleanly
        let over_err = store
            .contribute_vaquinha(&pool, &vaq.id, "u_bob", "Bob", 9)
            .await
            .unwrap_err();
        assert_eq!(over_err.0, StatusCode::BAD_REQUEST);

        // Alice leaves -> MUST restore exact buckets (5 starter, 4 sub, 10 pack) and create 0 PACK_PURCHASE rows!
        let (after_leave, refunded) = store
            .leave_listing(Some(&pool), &vaq.id, "u_alice")
            .await
            .expect("alice leave");
        assert_eq!(refunded, 12);
        assert_eq!(after_leave.collected_tokens, 0);

        let alice_wallet = get_wallet_balance(&pool, "u_alice").await.unwrap();
        assert_eq!(
            (
                alice_wallet.starter_balance,
                alice_wallet.sub_balance,
                alice_wallet.pack_balance
            ),
            (5, 4, 10)
        );

        let fake_pack_rows: (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM token_ledger WHERE user_id = 'u_alice' AND entry_type = 'PACK_PURCHASE'",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        assert_eq!(fake_pack_rows.0, 0, "Vaquinha refund must never emit PACK_PURCHASE");

        let refund_rows: (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM token_ledger WHERE user_id = 'u_alice' AND entry_type = 'VAQUINHA_REFUND'",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        assert_eq!(refund_rows.0, 1);

        // Bob funds all 20 tokens -> funded = true -> Owner starts campaign
        let (funded_vaq, _) = store
            .contribute_vaquinha(&pool, &vaq.id, "u_bob", "Bob", 20)
            .await
            .expect("bob funds full");
        assert!(funded_vaq.funded);

        let started = store
            .start_listing(&vaq.id, "u_owner", "player", Some("camp_123".to_string()))
            .await
            .expect("owner start vaquinha");
        assert!(started.campaign_started);
        assert_eq!(started.status, "started");

        // Once started, Bob cannot leave for a free refund
        let leave_after_start = store.leave_listing(Some(&pool), &vaq.id, "u_bob").await;
        assert_eq!(leave_after_start.unwrap_err().0, StatusCode::CONFLICT);

        let _ = fs::remove_file(&path);
    }
}
