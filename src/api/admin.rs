use std::collections::HashMap;
use std::io::Write;
use std::path::Path;

use axum::{
    extract::{Path as AxumPath, State},
    http::{HeaderMap, StatusCode},
    response::Json,
    routing::{delete, get, patch, post},
    Router,
};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::api::state::{extract_bearer_token, ServerState};
use crate::auth::UserPublic;
use crate::billing::{admin_adjust_tokens, ledger::LedgerError};
use crate::llm::skeleton_agent::SkeletonAgent;

const ADMIN_AUDIT_PATH: &str = "data/admin_audit.jsonl";

pub fn admin_router() -> Router<ServerState> {
    Router::new()
        .route("/api/admin/metrics", get(admin_get_metrics))
        .route("/api/admin/finance", get(admin_get_finance))
        .route("/api/admin/users", get(admin_list_users))
        .route("/api/admin/users/{id}/tokens", post(admin_adjust_user_tokens))
        .route("/api/admin/users/{id}", patch(admin_update_user))
        .route("/api/admin/users/{id}", delete(admin_delete_user))
        .route("/api/admin/campaigns", get(admin_list_campaigns))
        .route("/api/admin/campaigns/{id}", get(admin_get_campaign))
        .route("/api/admin/campaigns/{id}", delete(admin_delete_campaign))
        .route("/api/admin/premises", get(admin_list_premises))
        .route("/api/admin/premises", post(admin_save_premise))
        .route("/api/admin/premises/preview", post(admin_preview_premise))
        .route(
            "/api/admin/premises/{id}/publish",
            patch(admin_toggle_premise_publish),
        )
        .route("/api/admin/premises/{id}", delete(admin_delete_premise))
        .route("/api/admin/audit", get(admin_get_audit))
        .route("/api/admin/invites", get(admin_list_invites))
        .route("/api/admin/invites", post(admin_create_invites))
        .route("/api/admin/invites/{code}", delete(admin_delete_invite))
}

/// Valida identificadores usados em caminhos de arquivo para impedir path traversal.
pub fn is_safe_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 128
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

pub fn append_admin_audit_to(
    path: &str,
    admin: &UserPublic,
    action: &str,
    target_id: &str,
    details: Value,
) {
    if let Some(parent) = Path::new(path).parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    let entry = json!({
        "id": uuid::Uuid::new_v4().to_string(),
        "timestamp": chrono::Utc::now().to_rfc3339(),
        "admin_id": admin.id,
        "admin_email": admin.email,
        "action": action,
        "target_id": target_id,
        "details": details,
    });
    if let Ok(mut file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(path)
    {
        if let Ok(line) = serde_json::to_string(&entry) {
            let _ = writeln!(file, "{}", line);
        }
    }
}

fn append_admin_audit(admin: &UserPublic, action: &str, target_id: &str, details: Value) {
    append_admin_audit_to(ADMIN_AUDIT_PATH, admin, action, target_id, details.clone());
    let fb = crate::firebase::FirebaseClient::global();
    if fb.config.is_firestore_enabled() {
        let now = chrono::Utc::now();
        let ts = now.to_rfc3339();
        let doc_id = format!(
            "{}_{}",
            now.timestamp_millis(),
            &uuid::Uuid::new_v4().simple().to_string()[..8]
        );
        let admin_email = admin.email.clone();
        let action_owned = action.to_string();
        let target_owned = target_id.to_string();
        let payload = json!({
            "timestamp": ts,
            "admin_id": admin.id,
            "admin_email": admin_email,
            "action": action_owned,
            "target_id": target_owned,
            "details": details,
        });
        if let Ok(handle) = tokio::runtime::Handle::try_current() {
            handle.spawn(async move {
                let _ = fb
                    .firestore_log_entry(
                        "admin_audit_logs",
                        &doc_id,
                        &[
                            ("timestamp", &ts),
                            ("action", &action_owned),
                            ("admin_email", &admin_email),
                            ("target_id", &target_owned),
                        ],
                        &[],
                        &payload,
                    )
                    .await;
            });
        }
    }
}

pub fn read_admin_audit_from(path: &str, limit: usize) -> Vec<Value> {
    let Ok(content) = std::fs::read_to_string(path) else {
        return Vec::new();
    };
    let mut entries: Vec<Value> = content
        .lines()
        .filter(|l| !l.trim().is_empty())
        .filter_map(|l| serde_json::from_str::<Value>(l).ok())
        .collect();
    entries.reverse();
    entries.truncate(limit);
    entries
}

pub async fn require_admin(
    headers: &HeaderMap,
    state: &ServerState,
) -> Result<UserPublic, (StatusCode, Json<Value>)> {
    let token = match extract_bearer_token(headers) {
        Some(t) => t,
        None => {
            return Err((
                StatusCode::UNAUTHORIZED,
                Json(json!({ "status": "error", "message": "Autenticação requerida." })),
            ));
        }
    };

    match state.user_store.get_user_by_token(&token).await {
        Some(user) => {
            if user.role == "admin" && !user.suspended {
                Ok(user)
            } else {
                Err((
                    StatusCode::FORBIDDEN,
                    Json(json!({ "status": "error", "message": "Acesso restrito ao Painel Administrativo SaaS." })),
                ))
            }
        }
        None => Err((
            StatusCode::UNAUTHORIZED,
            Json(json!({ "status": "error", "message": "Sessão inválida." })),
        )),
    }
}

pub async fn admin_get_metrics(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let users = state.user_store.list_users().await;
    let total_users = users.len();
    let total_hosts = users
        .iter()
        .filter(|u| u.role == "host" || u.role == "admin")
        .count();
    let total_players = users.iter().filter(|u| u.role == "player").count();

    let rooms = state.rooms.read().await;
    let active_rooms = rooms.len();
    drop(rooms);

    let mut saved_campaigns_count = 0;
    if let Ok(entries) = std::fs::read_dir("data/campaigns") {
        saved_campaigns_count = entries.flatten().count();
    }

    let mut saved_premises_count = 0;
    if let Ok(entries) = std::fs::read_dir("data/premises") {
        saved_premises_count = entries.flatten().count();
    }

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "metrics": {
                "total_users": total_users,
                "total_hosts": total_hosts,
                "total_players": total_players,
                "active_rooms": active_rooms,
                "saved_campaigns": saved_campaigns_count,
                "saved_premises": saved_premises_count,
                "saas_tier": "Alpha Multi-Tenant"
            }
        })),
    )
}

pub async fn admin_get_finance(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let users = state.user_store.list_users().await;
    let paid_plan_users = users.iter().filter(|u| u.plan != "free").count() as i64;

    let Some(pool) = &state.db else {
        let est_sub_usd = (paid_plan_users as f64) * 14.99;
        return (
            StatusCode::OK,
            Json(json!({
                "status": "ok",
                "db_connected": false,
                "finance": {
                    "revenue": {
                        "packs_real_usd": 0.0,
                        "packs_estimated_usd": 0.0,
                        "subscriptions_real_usd": 0.0,
                        "subscriptions_estimated_usd": est_sub_usd,
                        "total_real_usd": 0.0,
                        "total_estimated_usd": est_sub_usd,
                        "active_subscriptions": 0,
                        "paid_plan_users": paid_plan_users,
                    },
                    "llm_costs": {
                        "gemini": { "cost_usd": 0.0, "input_tokens": 0, "output_tokens": 0, "cached_tokens": 0, "calls": 0 },
                        "deepseek": { "cost_usd": 0.0, "input_tokens": 0, "output_tokens": 0, "cached_tokens": 0, "calls": 0 },
                        "other": { "cost_usd": 0.0, "input_tokens": 0, "output_tokens": 0, "cached_tokens": 0, "calls": 0 },
                        "total_cost_usd": 0.0,
                    },
                    "gross_profit_usd": est_sub_usd,
                    "margin_pct": if est_sub_usd > 0.0 { 100.0 } else { 0.0 },
                }
            })),
        );
    };

    // Receita de pacotes e assinaturas via token_ledger
    let pack_row: (i64, i64) = sqlx::query_as(
        "SELECT
            COALESCE(SUM(CASE WHEN amount_cents IS NOT NULL THEN amount_cents ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN amount_cents IS NOT NULL THEN amount_cents ELSE MAX(pack_delta, 0) * 4 END), 0)
         FROM token_ledger
         WHERE status = 'COMMITTED' AND entry_type = 'PACK_PURCHASE'",
    )
    .fetch_one(pool)
    .await
    .unwrap_or((0, 0));

    let sub_row: (i64, i64) = sqlx::query_as(
        "SELECT
            COALESCE(SUM(CASE WHEN amount_cents IS NOT NULL THEN amount_cents ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN amount_cents IS NOT NULL THEN amount_cents ELSE 1499 END), 0)
         FROM token_ledger
         WHERE status = 'COMMITTED' AND entry_type IN ('SUBSCRIPTION_GRANT', 'SUB_GRANT', 'SUB_RENEWAL')",
    )
    .fetch_one(pool)
    .await
    .unwrap_or((0, 0));

    let active_subs: (i64,) =
        sqlx::query_as("SELECT COUNT(*) FROM subscriptions WHERE status = 'active'")
            .fetch_one(pool)
            .await
            .unwrap_or((0,));

    let packs_real_usd = pack_row.0 as f64 / 100.0;
    let packs_est_usd = pack_row.1 as f64 / 100.0;
    let subs_real_usd = sub_row.0 as f64 / 100.0;
    let subs_est_usd = if sub_row.1 > 0 {
        sub_row.1 as f64 / 100.0
    } else {
        (active_subs.0.max(paid_plan_users) as f64) * 14.99
    };

    let total_real_usd = packs_real_usd + subs_real_usd;
    let total_est_usd = packs_est_usd + subs_est_usd;

    // Custos LLM separados por provider (Gemini vs DeepSeek)
    let llm_rows: Vec<(String, f64, i64, i64, i64, i64)> = sqlx::query_as(
        "SELECT
            LOWER(provider),
            COALESCE(SUM(cost_usd), 0.0),
            COALESCE(SUM(input_tokens), 0),
            COALESCE(SUM(output_tokens), 0),
            COALESCE(SUM(cached_tokens), 0),
            COUNT(*)
         FROM llm_usage_logs
         GROUP BY LOWER(provider)",
    )
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    let mut gemini = (0.0_f64, 0_i64, 0_i64, 0_i64, 0_i64);
    let mut deepseek = (0.0_f64, 0_i64, 0_i64, 0_i64, 0_i64);
    let mut other = (0.0_f64, 0_i64, 0_i64, 0_i64, 0_i64);

    for (prov, cost, inp, outp, cached, calls) in llm_rows {
        if prov.contains("gemini") {
            gemini.0 += cost;
            gemini.1 += inp;
            gemini.2 += outp;
            gemini.3 += cached;
            gemini.4 += calls;
        } else if prov.contains("deepseek") {
            deepseek.0 += cost;
            deepseek.1 += inp;
            deepseek.2 += outp;
            deepseek.3 += cached;
            deepseek.4 += calls;
        } else {
            other.0 += cost;
            other.1 += inp;
            other.2 += outp;
            other.3 += cached;
            other.4 += calls;
        }
    }

    let total_llm_cost_usd = gemini.0 + deepseek.0 + other.0;
    let base_revenue = if total_real_usd > 0.0 {
        total_real_usd
    } else {
        total_est_usd
    };
    let gross_profit_usd = base_revenue - total_llm_cost_usd;
    let margin_pct = if base_revenue > 0.0 {
        (gross_profit_usd / base_revenue) * 100.0
    } else {
        0.0
    };

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "db_connected": true,
            "finance": {
                "revenue": {
                    "packs_real_usd": packs_real_usd,
                    "packs_estimated_usd": packs_est_usd,
                    "subscriptions_real_usd": subs_real_usd,
                    "subscriptions_estimated_usd": subs_est_usd,
                    "total_real_usd": total_real_usd,
                    "total_estimated_usd": total_est_usd,
                    "active_subscriptions": active_subs.0,
                    "paid_plan_users": paid_plan_users,
                },
                "llm_costs": {
                    "gemini": {
                        "cost_usd": gemini.0,
                        "input_tokens": gemini.1,
                        "output_tokens": gemini.2,
                        "cached_tokens": gemini.3,
                        "calls": gemini.4,
                    },
                    "deepseek": {
                        "cost_usd": deepseek.0,
                        "input_tokens": deepseek.1,
                        "output_tokens": deepseek.2,
                        "cached_tokens": deepseek.3,
                        "calls": deepseek.4,
                    },
                    "other": {
                        "cost_usd": other.0,
                        "input_tokens": other.1,
                        "output_tokens": other.2,
                        "cached_tokens": other.3,
                        "calls": other.4,
                    },
                    "total_cost_usd": total_llm_cost_usd,
                },
                "gross_profit_usd": gross_profit_usd,
                "margin_pct": margin_pct,
            }
        })),
    )
}

pub async fn admin_list_users(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let users = state.user_store.list_users().await;
    let mut wallet_map: HashMap<String, (i64, i64, i64)> = HashMap::new();

    if let Some(pool) = &state.db {
        if let Ok(rows) = sqlx::query_as::<_, (String, i64, i64, i64)>(
            "SELECT user_id, starter_balance, sub_balance, pack_balance FROM token_wallets",
        )
        .fetch_all(pool)
        .await
        {
            for (uid, s, sub, p) in rows {
                wallet_map.insert(uid, (s, sub, p));
            }
        }
    }

    let enriched: Vec<Value> = users
        .into_iter()
        .map(|u| {
            let (s, sub, p) = wallet_map.get(&u.id).copied().unwrap_or((0, 0, 0));
            json!({
                "id": u.id,
                "email": u.email,
                "name": u.name,
                "role": u.role,
                "plan": u.plan,
                "email_verified": u.email_verified,
                "preferred_locale": u.preferred_locale,
                "suspended": u.suspended,
                "created_at": u.created_at,
                "tokens": {
                    "starter_balance": s,
                    "sub_balance": sub,
                    "pack_balance": p,
                    "total_balance": s + sub + p,
                }
            })
        })
        .collect();

    (
        StatusCode::OK,
        Json(json!({ "status": "ok", "users": enriched })),
    )
}

#[derive(Deserialize)]
pub struct AdminAdjustTokensRequest {
    pub amount: i64,
    pub action: Option<String>, // "credit" | "debit" | "refund"
    pub bucket: Option<String>, // "pack" | "sub" | "starter"
    pub reason: String,
}

pub async fn admin_adjust_user_tokens(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(id): AxumPath<String>,
    Json(req): Json<AdminAdjustTokensRequest>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    if req.amount == 0 {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "Quantidade de tokens deve ser diferente de zero." })),
        );
    }

    let reason = req.reason.trim();
    if reason.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "Motivo obrigatório para ajuste de tokens." })),
        );
    }

    let users = state.user_store.list_users().await;
    if !users.iter().any(|u| u.id == id) {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Usuário não encontrado." })),
        );
    }

    let Some(pool) = &state.db else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Database pool não inicializado." })),
        );
    };

    let action = match req.action.as_deref() {
        Some("debit") => "debit",
        Some("refund") => "refund",
        Some("credit") => "credit",
        Some(other) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": format!("Ação inválida: {}", other) })),
            );
        }
        None => {
            if req.amount < 0 {
                "debit"
            } else {
                "credit"
            }
        }
    };

    match admin_adjust_tokens(
        pool,
        &id,
        req.amount,
        action,
        req.bucket.as_deref(),
        reason,
        &admin.id,
    )
    .await
    {
        Ok(bal) => {
            append_admin_audit(
                &admin,
                "ADMIN_ADJUST_TOKENS",
                &id,
                json!({
                    "action": action,
                    "amount": req.amount.abs(),
                    "bucket": req.bucket.as_deref().unwrap_or("auto"),
                    "reason": reason,
                    "new_total": bal.total(),
                }),
            );
            (
                StatusCode::OK,
                Json(json!({
                    "status": "ok",
                    "user_id": id,
                    "tokens": {
                        "starter_balance": bal.starter_balance,
                        "sub_balance": bal.sub_balance,
                        "pack_balance": bal.pack_balance,
                        "total_balance": bal.total(),
                    }
                })),
            )
        }
        Err(LedgerError::InsufficientTokens {
            required,
            available,
        }) => (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "status": "error",
                "message": format!("Saldo insuficiente para débito: requerido {}, disponível {}.", required, available),
            })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": format!("{e:?}") })),
        ),
    }
}

#[derive(Deserialize)]
pub struct AdminUpdateUserRequest {
    pub plan: Option<String>,
    pub suspended: Option<bool>,
}

pub async fn admin_update_user(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(id): AxumPath<String>,
    Json(req): Json<AdminUpdateUserRequest>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    if req.suspended == Some(true) && id == admin.id {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "Não é permitido suspender a própria conta administrativa." })),
        );
    }

    match state
        .user_store
        .admin_update_user(&id, req.plan.as_deref(), req.suspended)
        .await
    {
        Ok(updated) => {
            append_admin_audit(
                &admin,
                "ADMIN_UPDATE_USER",
                &id,
                json!({
                    "plan": req.plan,
                    "suspended": req.suspended,
                }),
            );
            (
                StatusCode::OK,
                Json(json!({ "status": "ok", "user": updated })),
            )
        }
        Err(msg) if msg.contains("não encontrado") => (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": msg })),
        ),
        Err(msg) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": msg })),
        ),
    }
}

pub async fn admin_delete_user(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    match state.user_store.admin_delete_user(&id, &admin.id).await {
        Ok(removed) => {
            append_admin_audit(
                &admin,
                "ADMIN_DELETE_USER",
                &id,
                json!({ "email": removed.email, "role": removed.role }),
            );
            (
                StatusCode::OK,
                Json(json!({
                    "status": "ok",
                    "message": "Usuário excluído com sucesso.",
                    "deleted_user": removed
                })),
            )
        }
        Err(msg) if msg.contains("não encontrado") => (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": msg })),
        ),
        Err(msg) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": msg })),
        ),
    }
}

fn summarize_campaign_dir(dir: &Path, active_rooms: &HashMap<String, String>) -> Option<Value> {
    let manifest_path = dir.join("manifest.json");
    let content = std::fs::read_to_string(&manifest_path).ok()?;
    let manifest: Value = serde_json::from_str(&content).ok()?;

    let campaign_id = manifest["campaign_id"]
        .as_str()
        .or_else(|| dir.file_name().and_then(|s| s.to_str()))?
        .to_string();
    let room_code = manifest["room_code"].as_str().unwrap_or("").to_string();
    let owner = manifest["host_player_id"]
        .as_str()
        .unwrap_or("desconhecido")
        .to_string();
    let style = manifest["literary_style"]
        .as_str()
        .unwrap_or("Fantasia Sombria")
        .to_string();
    let title = manifest["hidden_skeleton"]["expected_acts"]
        .as_array()
        .and_then(|acts| acts.first())
        .and_then(|a| a["arc_name"].as_str().or_else(|| a["title"].as_str()))
        .or_else(|| manifest["premise"].as_str())
        .unwrap_or("Campanha Sem Título")
        .to_string();

    let chapter = manifest["hidden_skeleton"]["expected_acts"]
        .as_array()
        .and_then(|acts| {
            acts.iter()
                .find(|a| !a["completed"].as_bool().unwrap_or(false))
                .or_else(|| acts.last())
        })
        .map(|a| {
            let num = a["act_number"].as_u64().unwrap_or(1);
            let t = a["title"].as_str().unwrap_or("");
            if t.is_empty() {
                format!("Capítulo {}", num)
            } else {
                format!("Cap. {}: {}", num, t)
            }
        })
        .unwrap_or_else(|| "Capítulo 1".to_string());

    let is_live = active_rooms.contains_key(&room_code);
    let status = if is_live { "active" } else { "saved" };
    let players_count = manifest["player_ids"]
        .as_array()
        .map(|a| a.len())
        .unwrap_or(0);

    let updated_at = std::fs::metadata(&manifest_path)
        .and_then(|m| m.modified())
        .ok()
        .map(|t| chrono::DateTime::<chrono::Utc>::from(t).to_rfc3339())
        .unwrap_or_default();

    Some(json!({
        "campaign_id": campaign_id,
        "room_code": room_code,
        "title": title,
        "owner": owner,
        "style": style,
        "status": status,
        "chapter": chapter,
        "players_count": players_count,
        "premise": manifest["premise"].as_str().unwrap_or(""),
        "updated_at": updated_at,
    }))
}

pub async fn admin_list_campaigns(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let rooms = state.rooms.read().await;
    let active_rooms: HashMap<String, String> = rooms
        .keys()
        .map(|k| (k.clone(), k.clone()))
        .collect();
    drop(rooms);

    let mut list = Vec::new();
    if let Ok(entries) = std::fs::read_dir("data/campaigns") {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                if let Some(summary) = summarize_campaign_dir(&path, &active_rooms) {
                    list.push(summary);
                }
            }
        }
    }

    (
        StatusCode::OK,
        Json(json!({ "status": "ok", "campaigns": list })),
    )
}

fn read_json_dir_entries(dir: &Path) -> Vec<Value> {
    let mut items = Vec::new();
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(content) = std::fs::read_to_string(&path) {
                    if let Ok(val) = serde_json::from_str::<Value>(&content) {
                        items.push(val);
                    }
                }
            }
        }
    }
    items
}

pub async fn admin_get_campaign(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    if !is_safe_id(&id) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "ID de campanha inválido." })),
        );
    }

    let base_dir = Path::new("data/campaigns").join(&id);
    if !base_dir.exists() || !base_dir.is_dir() {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Campanha não encontrada." })),
        );
    }

    let manifest: Value = std::fs::read_to_string(base_dir.join("manifest.json"))
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_else(|| json!({}));

    let active_scene: Value = std::fs::read_to_string(base_dir.join("active_scene.json"))
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or(Value::Null);

    let players = read_json_dir_entries(&base_dir.join("entities").join("players"));
    let world_entities = read_json_dir_entries(&base_dir.join("entities").join("world"));

    let chronicle: Vec<Value> = std::fs::read_to_string(base_dir.join("chronicle_log.jsonl"))
        .map(|s| {
            s.lines()
                .filter(|l| !l.trim().is_empty())
                .map(|l| serde_json::from_str::<Value>(l).unwrap_or_else(|_| json!({ "raw": l })))
                .collect()
        })
        .unwrap_or_default();

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "campaign": {
                "campaign_id": id,
                "premise": manifest["premise"],
                "literary_style": manifest["literary_style"],
                "skeleton": manifest["hidden_skeleton"],
                "characters": players,
                "world": {
                    "active_scene": active_scene,
                    "entities": world_entities,
                },
                "chronicle": chronicle,
                "manifest": manifest,
            }
        })),
    )
}

pub async fn admin_delete_campaign(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    if !is_safe_id(&id) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "ID de campanha inválido." })),
        );
    }

    let base_dir = Path::new("data/campaigns").join(&id);
    if !base_dir.exists() {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Campanha não encontrada." })),
        );
    }

    // Remove da memória caso esteja ativa
    {
        let mut campaigns = state.campaigns.write().await;
        if let Some(camp_arc) = campaigns.remove(&id) {
            let room_code = camp_arc.read().await.room_code.clone();
            let mut rooms = state.rooms.write().await;
            rooms.remove(&room_code);
        }
    }

    if let Err(e) = std::fs::remove_dir_all(&base_dir) {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        );
    }

    append_admin_audit(
        &admin,
        "ADMIN_DELETE_CAMPAIGN",
        &id,
        json!({ "deleted": true }),
    );

    (
        StatusCode::OK,
        Json(json!({ "status": "ok", "message": "Campanha removida com sucesso." })),
    )
}

pub async fn admin_list_premises(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let mut premises = Vec::new();

    // 1. Premissas oficiais (data/premises)
    if let Ok(entries) = std::fs::read_dir("data/premises") {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(content) = std::fs::read_to_string(&path) {
                    if let Ok(mut val) = serde_json::from_str::<Value>(&content) {
                        if val.get("published").is_none() {
                            val["published"] = json!(true);
                        }
                        if val.get("source").is_none() {
                            val["source"] = json!("official");
                        }
                        premises.push(val);
                    }
                }
            }
        }
    }

    // 2. Premissas de usuários (data/user_premises, se existir)
    if let Ok(entries) = std::fs::read_dir("data/user_premises") {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(content) = std::fs::read_to_string(&path) {
                    if let Ok(mut val) = serde_json::from_str::<Value>(&content) {
                        val["source"] = json!("user");
                        if val.get("published").is_none() {
                            val["published"] = json!(false);
                        }
                        premises.push(val);
                    }
                }
            }
        }
    }

    // 3. Premissas de campanhas dos usuários para curadoria
    if let Ok(entries) = std::fs::read_dir("data/campaigns") {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                let manifest_path = path.join("manifest.json");
                if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                    if let Ok(manifest) = serde_json::from_str::<Value>(&content) {
                        let premise_text = manifest["premise"].as_str().unwrap_or("").trim();
                        if !premise_text.is_empty() {
                            let cid = manifest["campaign_id"]
                                .as_str()
                                .unwrap_or("")
                                .to_string();
                            premises.push(json!({
                                "id": format!("camp_{}", cid),
                                "campaign_id": cid,
                                "title": manifest["hidden_skeleton"]["expected_acts"]
                                    .as_array()
                                    .and_then(|a| a.first())
                                    .and_then(|x| x["arc_name"].as_str())
                                    .unwrap_or("Premissa de Campanha"),
                                "premise": premise_text,
                                "style": manifest["literary_style"].as_str().unwrap_or("Fantasia Sombria"),
                                "literary_style": manifest["literary_style"].as_str().unwrap_or("Fantasia Sombria"),
                                "skeleton": manifest["hidden_skeleton"],
                                "published": false,
                                "locale": "pt",
                                "source": "user_campaign",
                                "owner": manifest["host_player_id"],
                            }));
                        }
                    }
                }
            }
        }
    }

    (
        StatusCode::OK,
        Json(json!({ "status": "ok", "premises": premises })),
    )
}

pub async fn admin_save_premise(
    headers: HeaderMap,
    State(state): State<ServerState>,
    Json(payload): Json<Value>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    let dir = "data/premises";
    if let Err(e) = std::fs::create_dir_all(dir) {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        );
    }

    let id = payload["id"]
        .as_str()
        .map(|s| s.to_string())
        .unwrap_or_else(|| uuid::Uuid::new_v4().to_string());

    if !is_safe_id(&id) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "ID de premissa inválido." })),
        );
    }

    let title = payload["title"]
        .as_str()
        .unwrap_or("Premissa Sem Título")
        .to_string();

    let raw_premise = payload["premise"].as_str().unwrap_or("").to_string();

    let literary_style = payload["style"]
        .as_str()
        .or_else(|| payload["literary_style"].as_str())
        .unwrap_or("Fantasia Sombria")
        .to_string();

    let published = payload["published"].as_bool().unwrap_or(true);
    let locale = payload["locale"].as_str().unwrap_or("pt").to_string();
    let cover_hint = payload["cover_hint"]
        .as_str()
        .map(|s| s.to_string())
        .unwrap_or_default();

    // Processo Revisor Editorial de IA (Duas Vias Gemini + DeepSeek)
    let should_refine = payload["auto_refine_ai"].as_bool().unwrap_or(true);
    let final_premise = if should_refine && !raw_premise.trim().is_empty() {
        println!(
            ">>> [ADMIN_AI] Refinando premissa '{}' via processo editorial de IA...",
            title
        );
        match state
            .orchestrator
            .refine_premise(&title, &raw_premise, &literary_style)
            .await
        {
            Ok(refined) => {
                println!(">>> [ADMIN_AI] Premissa refinada com sucesso!");
                refined
            }
            Err(e) => {
                println!(
                    ">>> [ADMIN_AI] Fallback de refinamento: {}. Usando premissa original.",
                    e
                );
                raw_premise.clone()
            }
        }
    } else {
        raw_premise.clone()
    };

    let mut full_payload = payload.clone();
    full_payload["id"] = json!(id);
    full_payload["title"] = json!(title);
    full_payload["premise"] = json!(final_premise);
    full_payload["raw_premise_submitted"] = json!(raw_premise);
    full_payload["style"] = json!(literary_style);
    full_payload["literary_style"] = json!(literary_style);
    full_payload["published"] = json!(published);
    full_payload["locale"] = json!(locale);
    full_payload["cover_hint"] = json!(cover_hint);
    full_payload["source"] = json!("official");
    full_payload["ai_refined"] = json!(should_refine);
    if payload.get("skeleton").is_some() {
        full_payload["skeleton"] = payload["skeleton"].clone();
    }

    // Se o payload já traz entidades da prévia, usa-as diretamente; caso contrário, roda a análise
    let analysis_opt = if full_payload.get("custom_monsters").is_none()
        || full_payload["custom_monsters"]
            .as_array()
            .map_or(true, |a| a.is_empty())
    {
        let combined_for_analysis = format!(
            "{}\n\nREGISTROS E ENTIDADES HOMEBREW ORIGINAIS:\n{}",
            final_premise, raw_premise
        );
        let analysis = match state
            .skeleton_agent
            .analyze_premise_requirements(&combined_for_analysis, &literary_style, 10)
            .await
        {
            Ok(v) => v,
            Err(_) => {
                SkeletonAgent::deterministic_premise_analysis(&combined_for_analysis, 10)
            }
        };
        if let Some(monsters) = analysis.get("custom_monsters") {
            full_payload["custom_monsters"] = monsters.clone();
        }
        if let Some(overrides) = analysis.get("subclass_overrides") {
            full_payload["subclass_overrides"] = overrides.clone();
        }
        if let Some(spells) = analysis.get("custom_spells") {
            full_payload["custom_spells"] = spells.clone();
        }
        Some(analysis)
    } else {
        None
    };

    if full_payload.get("created_at").is_none() {
        full_payload["created_at"] = json!(chrono::Utc::now().to_rfc3339());
    }

    // Normalização e extração de Tags no Admin
    let mut raw_tags: Vec<String> = full_payload
        .get("tags")
        .and_then(|t| t.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|v| v.as_str().map(|s| s.trim().to_string()))
                .filter(|s| !s.is_empty())
                .collect()
        })
        .unwrap_or_default();

    if raw_tags.is_empty() {
        if let Some(ref analysis) = analysis_opt {
            if let Some(analysis_tags) = analysis.get("tags").and_then(|t| t.as_array()) {
                for at in analysis_tags {
                    if let Some(s) = at.as_str() {
                        let trimmed = s.trim().to_string();
                        if !trimmed.is_empty() && !raw_tags.contains(&trimmed) {
                            raw_tags.push(trimmed);
                        }
                    }
                }
            }
        }
    }

    let mut tags = Vec::new();
    for t in raw_tags {
        for word in t.split_whitespace() {
            let clean = word
                .trim_matches(|c: char| !c.is_alphanumeric())
                .to_lowercase();
            if !clean.is_empty() && !tags.contains(&clean) {
                tags.push(clean);
            }
        }
    }

    if tags.is_empty() {
        let title_lower = title.to_lowercase();
        let style_lower = literary_style.to_lowercase();
        let premise_lower = raw_premise.to_lowercase();
        let full_text = format!("{} {} {}", title_lower, style_lower, premise_lower);
        tags = SkeletonAgent::extract_deterministic_tags(&full_text);
    }
    let mut unique_tags = Vec::new();
    for tag in tags {
        if !unique_tags.contains(&tag) {
            unique_tags.push(tag);
        }
    }
    full_payload["tags"] = json!(unique_tags);

    let file_path = format!("{}/{}.json", dir, id);
    match serde_json::to_string_pretty(&full_payload) {
        Ok(json_str) => {
            if let Err(e) = std::fs::write(&file_path, json_str) {
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({ "status": "error", "message": e.to_string() })),
                );
            }
            append_admin_audit(
                &admin,
                "ADMIN_SAVE_PREMISE",
                &id,
                json!({ "title": title, "published": published, "locale": locale }),
            );
            (
                StatusCode::OK,
                Json(json!({
                    "status": "success",
                    "id": id,
                    "title": title,
                    "premise": final_premise,
                    "published": published,
                    "locale": locale,
                    "ai_refined": should_refine,
                    "message": "Premissa revisada e gravada com sucesso no catálogo oficial."
                })),
            )
        }
        Err(e) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

pub async fn admin_toggle_premise_publish(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    if !is_safe_id(&id) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "ID de premissa inválido." })),
        );
    }

    let file_path = Path::new("data/premises").join(format!("{}.json", id));
    if !file_path.exists() {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Premissa não encontrada." })),
        );
    }

    let Ok(content) = std::fs::read_to_string(&file_path) else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": "Erro ao ler premissa." })),
        );
    };
    let Ok(mut val) = serde_json::from_str::<Value>(&content) else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": "JSON da premissa corrompido." })),
        );
    };

    let current = val["published"].as_bool().unwrap_or(true);
    let next = !current;
    val["published"] = json!(next);

    match serde_json::to_string_pretty(&val) {
        Ok(s) => {
            if let Err(e) = std::fs::write(&file_path, s) {
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({ "status": "error", "message": e.to_string() })),
                );
            }
            append_admin_audit(
                &admin,
                "ADMIN_TOGGLE_PREMISE_PUBLISH",
                &id,
                json!({ "published": next }),
            );
            (
                StatusCode::OK,
                Json(json!({
                    "status": "ok",
                    "id": id,
                    "published": next,
                })),
            )
        }
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

pub async fn admin_preview_premise(
    headers: HeaderMap,
    State(state): State<ServerState>,
    Json(payload): Json<Value>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let title = payload["title"]
        .as_str()
        .unwrap_or("Premissa Sem Título")
        .to_string();

    let raw_premise = payload["premise"].as_str().unwrap_or("").to_string();

    let literary_style = payload["style"]
        .as_str()
        .or_else(|| payload["literary_style"].as_str())
        .unwrap_or("Fantasia Sombria")
        .to_string();

    let slider = payload["dramatic_focus_slider"].as_u64().unwrap_or(10) as u32;

    let should_refine = payload["auto_refine_ai"].as_bool().unwrap_or(true);

    let refined_premise = if should_refine && !raw_premise.trim().is_empty() {
        println!(
            ">>> [ADMIN_AI] Gerando prévia de refinamento para '{}'...",
            title
        );
        match state
            .orchestrator
            .refine_premise(&title, &raw_premise, &literary_style)
            .await
        {
            Ok(refined) => refined,
            Err(e) => {
                println!(
                    ">>> [ADMIN_AI] Fallback de prévia: {}. Mantendo original.",
                    e
                );
                raw_premise.clone()
            }
        }
    } else {
        raw_premise.clone()
    };

    let combined_for_analysis = format!(
        "{}\n\nREGISTROS E ENTIDADES HOMEBREW ORIGINAIS:\n{}",
        refined_premise, raw_premise
    );
    let analysis = match state
        .skeleton_agent
        .analyze_premise_requirements(&combined_for_analysis, &literary_style, slider)
        .await
    {
        Ok(v) => v,
        Err(_) => SkeletonAgent::deterministic_premise_analysis(&combined_for_analysis, slider),
    };

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "title": title,
            "raw_premise": raw_premise,
            "refined_premise": refined_premise,
            "literary_style": literary_style,
            "dramatic_focus_slider": slider,
            "ai_refined": should_refine,
            "analysis": analysis
        })),
    )
}

pub async fn admin_delete_premise(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(id): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    if !is_safe_id(&id) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "ID de premissa inválido." })),
        );
    }

    let dir = "data/premises";
    let file_path = format!("{}/{}.json", dir, id);
    if Path::new(&file_path).exists() {
        if let Err(e) = std::fs::remove_file(&file_path) {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": e.to_string() })),
            );
        }
        append_admin_audit(&admin, "ADMIN_DELETE_PREMISE", &id, json!({ "deleted": true, "source": "official" }));
        return (
            StatusCode::OK,
            Json(json!({ "status": "success", "message": "História pré-construída excluída do catálogo oficial." })),
        );
    }

    let user_file_path = format!("data/user_premises/{}.json", id);
    if Path::new(&user_file_path).exists() {
        if let Err(e) = std::fs::remove_file(&user_file_path) {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": e.to_string() })),
            );
        }
        append_admin_audit(&admin, "ADMIN_DELETE_PREMISE", &id, json!({ "deleted": true, "source": "user" }));
        return (
            StatusCode::OK,
            Json(json!({ "status": "success", "message": "Premissa de usuário excluída com sucesso." })),
        );
    }

    if let Some(campaign_id) = id.strip_prefix("camp_") {
        if is_safe_id(campaign_id) {
            let manifest_path = format!("data/campaigns/{}/manifest.json", campaign_id);
            if Path::new(&manifest_path).exists() {
                if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                    if let Ok(mut manifest) = serde_json::from_str::<Value>(&content) {
                        manifest["premise"] = json!("");
                        if let Ok(serialized) = serde_json::to_string_pretty(&manifest) {
                            if let Err(e) = std::fs::write(&manifest_path, serialized) {
                                return (
                                    StatusCode::INTERNAL_SERVER_ERROR,
                                    Json(json!({ "status": "error", "message": e.to_string() })),
                                );
                            }
                            append_admin_audit(&admin, "ADMIN_CLEAR_CAMPAIGN_PREMISE", &id, json!({ "cleared": true, "campaign_id": campaign_id }));
                            return (
                                StatusCode::OK,
                                Json(json!({ "status": "success", "message": "Premissa da campanha removida com sucesso." })),
                            );
                        }
                    }
                }
            }
        }
    }

    (
        StatusCode::NOT_FOUND,
        Json(json!({ "status": "error", "message": "História não encontrada." })),
    )
}

pub async fn admin_get_audit(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let entries = read_admin_audit_from(ADMIN_AUDIT_PATH, 100);
    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "count": entries.len(),
            "entries": entries,
        })),
    )
}

#[derive(Deserialize)]
pub struct CreateInviteRequest {
    pub code: Option<String>,
    pub note: Option<String>,
    pub max_uses: Option<i64>,
    pub count: Option<usize>,
}

pub async fn admin_list_invites(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    if let Err(res) = require_admin(&headers, &state).await {
        return res;
    }

    let Some(pool) = state.db.as_ref() else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Banco de dados indisponível." })),
        );
    };

    let rows: Result<Vec<(String, String, Option<String>, i64, i64, String, i64, String)>, _> =
        sqlx::query_as(
            "SELECT code, created_by, note, max_uses, uses, used_by_emails, active, created_at \
             FROM invite_codes ORDER BY created_at DESC",
        )
        .fetch_all(pool)
        .await;

    match rows {
        Ok(list) => {
            let invites: Vec<Value> = list
                .into_iter()
                .map(|(code, created_by, note, max_uses, uses, used_by_json, active, created_at)| {
                    let used_by: Vec<String> =
                        serde_json::from_str(&used_by_json).unwrap_or_default();
                    json!({
                        "code": code,
                        "created_by": created_by,
                        "note": note,
                        "max_uses": max_uses,
                        "uses": uses,
                        "used_by_emails": used_by,
                        "active": active != 0,
                        "created_at": created_at,
                    })
                })
                .collect();
            (
                StatusCode::OK,
                Json(json!({ "status": "ok", "count": invites.len(), "invites": invites })),
            )
        }
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

pub async fn admin_create_invites(
    headers: HeaderMap,
    State(state): State<ServerState>,
    Json(req): Json<CreateInviteRequest>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    let Some(pool) = state.db.as_ref() else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Banco de dados indisponível." })),
        );
    };

    let max_uses = req.max_uses.unwrap_or(1).clamp(1, 1000);
    let count = if req.code.is_some() {
        1
    } else {
        req.count.unwrap_or(1).clamp(1, 50)
    };
    let now = chrono::Utc::now().to_rfc3339();
    let mut created = Vec::new();

    for _ in 0..count {
        let code = req
            .code
            .as_deref()
            .map(|s| s.trim().to_uppercase())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| {
                let raw = uuid::Uuid::new_v4().simple().to_string().to_uppercase();
                format!("LOREIA-{}-{}", &raw[..4], &raw[4..8])
            });

        if !is_safe_id(&code) {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": "Código de convite inválido." })),
            );
        }

        match sqlx::query(
            "INSERT INTO invite_codes (code, created_by, note, max_uses, uses, used_by_emails, active, created_at) \
             VALUES (?, ?, ?, ?, 0, '[]', 1, ?)",
        )
        .bind(&code)
        .bind(&admin.email)
        .bind(req.note.as_deref())
        .bind(max_uses)
        .bind(&now)
        .execute(pool)
        .await
        {
            Ok(_) => {
                sync_invite_to_firestore(pool, &code).await;
                append_admin_audit(
                    &admin,
                    "ADMIN_CREATE_INVITE",
                    &code,
                    json!({ "max_uses": max_uses, "note": req.note }),
                );
                created.push(json!({
                    "code": code,
                    "max_uses": max_uses,
                    "note": req.note,
                    "active": true,
                    "created_at": now,
                }));
            }
            Err(e) => {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({ "status": "error", "message": format!("Erro ao criar convite: {e}") })),
                );
            }
        }
    }

    (
        StatusCode::CREATED,
        Json(json!({ "status": "ok", "created": created })),
    )
}

pub async fn admin_delete_invite(
    headers: HeaderMap,
    State(state): State<ServerState>,
    AxumPath(code): AxumPath<String>,
) -> (StatusCode, Json<Value>) {
    let admin = match require_admin(&headers, &state).await {
        Ok(a) => a,
        Err(res) => return res,
    };

    let code_norm = code.trim().to_uppercase();
    if !is_safe_id(&code_norm) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "Código inválido." })),
        );
    }

    let Some(pool) = state.db.as_ref() else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "status": "error", "message": "Banco de dados indisponível." })),
        );
    };

    match sqlx::query("DELETE FROM invite_codes WHERE code = ?")
        .bind(&code_norm)
        .execute(pool)
        .await
    {
        Ok(res) if res.rows_affected() > 0 => {
            let fb = crate::firebase::FirebaseClient::global();
            if fb.config.is_firestore_enabled() {
                if let Err(err) = fb.firestore_delete("invite_codes", &code_norm).await {
                    eprintln!(">>> [INVITES:FIRESTORE] Falha ao remover convite {code_norm}: {err}");
                }
            }
            append_admin_audit(&admin, "ADMIN_DELETE_INVITE", &code_norm, json!({ "deleted": true }));
            (
                StatusCode::OK,
                Json(json!({ "status": "success", "message": "Código de convite removido." })),
            )
        }
        Ok(_) => (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Código de convite não encontrado." })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": e.to_string() })),
        ),
    }
}

/// Espelha um código de convite do SQLite para o Firestore (`invite_codes/{code}`).
pub async fn sync_invite_to_firestore(pool: &sqlx::SqlitePool, code: &str) {
    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_firestore_enabled() {
        return;
    }
    let row: Option<(String, String, Option<String>, i64, i64, String, i64, String)> =
        sqlx::query_as(
            "SELECT code, created_by, note, max_uses, uses, used_by_emails, active, created_at \
             FROM invite_codes WHERE code = ?",
        )
        .bind(code)
        .fetch_optional(pool)
        .await
        .unwrap_or(None);

    if let Some((code, created_by, note, max_uses, uses, used_by_emails, active, created_at)) = row {
        let payload = json!({
            "code": code,
            "created_by": created_by,
            "note": note,
            "max_uses": max_uses,
            "uses": uses,
            "used_by_emails": used_by_emails,
            "active": active,
            "created_at": created_at,
        });
        if let Err(err) = fb.firestore_set_json("invite_codes", &code, &payload).await {
            eprintln!(">>> [INVITES:FIRESTORE] Falha ao sincronizar convite {code}: {err}");
        }
    }
}

/// Restaura todos os códigos de convite do Firestore para o SQLite local no boot do servidor.
pub async fn hydrate_invites_from_firestore(pool: &sqlx::SqlitePool) {
    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_firestore_enabled() {
        return;
    }
    match fb.firestore_list_json("invite_codes").await {
        Ok(docs) => {
            let mut loaded = 0usize;
            for (_doc_id, val) in docs {
                let Some(code) = val["code"].as_str() else { continue };
                let created_by = val["created_by"].as_str().unwrap_or("admin");
                let note = val["note"].as_str();
                let max_uses = val["max_uses"].as_i64().unwrap_or(1);
                let uses = val["uses"].as_i64().unwrap_or(0);
                let used_by_emails = val["used_by_emails"].as_str().unwrap_or("[]");
                let active = val["active"].as_i64().unwrap_or(1);
                let created_at = val["created_at"].as_str().unwrap_or("");
                if sqlx::query(
                    "INSERT OR REPLACE INTO invite_codes \
                     (code, created_by, note, max_uses, uses, used_by_emails, active, created_at) \
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                )
                .bind(code)
                .bind(created_by)
                .bind(note)
                .bind(max_uses)
                .bind(uses)
                .bind(used_by_emails)
                .bind(active)
                .bind(created_at)
                .execute(pool)
                .await
                .is_ok()
                {
                    loaded += 1;
                }
            }
            println!(">>> [INVITES:FIRESTORE] {loaded} código(s) de convite restaurado(s) do Firestore.");
        }
        Err(err) => {
            eprintln!(">>> [INVITES:FIRESTORE] Erro ao hidratar convites: {err}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;
    use tokio::sync::RwLock;

    use crate::auth::UserStore;
    use crate::billing::{get_user_ledger, get_wallet_balance};
    use crate::db::init_sqlite_pool;
    use crate::llm::{EnvironmentAgent, NarrativeOrchestrator};

    async fn make_test_state(user_dir: &str, with_db: bool) -> ServerState {
        let db = if with_db {
            Some(init_sqlite_pool("sqlite::memory:").await.unwrap())
        } else {
            None
        };
        ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new("dummy".to_string())),
            environment_agent: Arc::new(EnvironmentAgent::new("dummy".to_string())),
            orchestrator: Arc::new(NarrativeOrchestrator::new(
                "dummy".to_string(),
                "dummy".to_string(),
            )),
            user_store: Arc::new(UserStore::new(user_dir)),
            db,
        }
    }

    fn bearer_headers(token: &str) -> HeaderMap {
        let mut h = HeaderMap::new();
        h.insert(
            "authorization",
            format!("Bearer {}", token).parse().unwrap(),
        );
        h
    }

    #[test]
    fn test_is_safe_id_blocks_path_traversal() {
        assert!(is_safe_id("79cc8317-2ccb-4276-b7a0-19ff3f656f65"));
        assert!(is_safe_id("campaign_alpha"));
        assert!(!is_safe_id(""));
        assert!(!is_safe_id(".."));
        assert!(!is_safe_id("../etc/passwd"));
        assert!(!is_safe_id("foo/bar"));
        assert!(!is_safe_id("foo\\bar"));
        assert!(!is_safe_id("foo.json"));
    }

    #[tokio::test]
    async fn test_require_admin_rbac() {
        let dir = format!("/tmp/rpg_admin_rbac_{}", uuid::Uuid::new_v4());
        let state = make_test_state(&dir, false).await;

        // No token -> 401
        let res_no_tok = require_admin(&HeaderMap::new(), &state).await;
        assert_eq!(res_no_tok.unwrap_err().0, StatusCode::UNAUTHORIZED);

        // Non-admin host -> 403
        let (_host, host_tok, _) = state
            .user_store
            .register("host@example.com", "Host", "secret123", None)
            .await
            .unwrap();
        let res_host = require_admin(&bearer_headers(&host_tok), &state).await;
        assert_eq!(res_host.unwrap_err().0, StatusCode::FORBIDDEN);

        // Admin -> Ok
        let (_admin, admin_tok) = state
            .user_store
            .login_admin("admin@rpg.local", "admin123")
            .await
            .unwrap();
        let res_admin = require_admin(&bearer_headers(&admin_tok), &state).await;
        assert!(res_admin.is_ok());

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_admin_finance_aggregation_with_sqlite() {
        let dir = format!("/tmp/rpg_admin_fin_{}", uuid::Uuid::new_v4());
        let state = make_test_state(&dir, true).await;
        let pool = state.db.as_ref().unwrap();

        let now = chrono::Utc::now().to_rfc3339();
        // Pack purchase: $19.99 (1999 cents), Subscription: $14.99 (1499 cents) => total $34.98
        sqlx::query(
            "INSERT INTO token_ledger (id, user_id, entry_type, pack_delta, total_delta, balance_after, status, amount_cents, created_at)
             VALUES ('l1', 'u1', 'PACK_PURCHASE', 500, 500, 500, 'COMMITTED', 1999, ?),
                    ('l2', 'u1', 'SUBSCRIPTION_GRANT', 0, 450, 950, 'COMMITTED', 1499, ?)",
        )
        .bind(&now)
        .bind(&now)
        .execute(pool)
        .await
        .unwrap();

        // LLM usage logs: Gemini $1.50, DeepSeek $2.50 => total $4.00
        sqlx::query(
            "INSERT INTO llm_usage_logs (id, user_id, campaign_id, action_type, provider, model, input_tokens, output_tokens, cached_tokens, cost_usd, latency_ms, created_at)
             VALUES ('u1', 'u1', 'c1', 'turn', 'gemini', 'gemini-3.5-flash-lite', 1000, 500, 100, 1.50, 200, ?),
                    ('u2', 'u1', 'c1', 'turn', 'deepseek', 'deepseek-chat', 2000, 800, 0, 2.50, 400, ?)",
        )
        .bind(&now)
        .bind(&now)
        .execute(pool)
        .await
        .unwrap();

        let (_admin, admin_tok) = state
            .user_store
            .login_admin("admin@rpg.local", "admin123")
            .await
            .unwrap();

        let (status, Json(body)) =
            admin_get_finance(bearer_headers(&admin_tok), State(state.clone())).await;
        assert_eq!(status, StatusCode::OK);

        let fin = &body["finance"];
        assert!((fin["revenue"]["packs_real_usd"].as_f64().unwrap() - 19.99).abs() < 0.001);
        assert!((fin["revenue"]["subscriptions_real_usd"].as_f64().unwrap() - 14.99).abs() < 0.001);
        assert!((fin["llm_costs"]["gemini"]["cost_usd"].as_f64().unwrap() - 1.50).abs() < 0.001);
        assert!((fin["llm_costs"]["deepseek"]["cost_usd"].as_f64().unwrap() - 2.50).abs() < 0.001);
        assert!((fin["llm_costs"]["total_cost_usd"].as_f64().unwrap() - 4.00).abs() < 0.001);
        assert!((fin["gross_profit_usd"].as_f64().unwrap() - 30.98).abs() < 0.01);
        assert!(fin["margin_pct"].as_f64().unwrap() > 80.0);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_admin_users_tokens_update_and_delete() {
        let dir = format!("/tmp/rpg_admin_users_{}", uuid::Uuid::new_v4());
        let state = make_test_state(&dir, true).await;
        let pool = state.db.as_ref().unwrap();

        let (admin, admin_tok) = state
            .user_store
            .login_admin("admin@rpg.local", "admin123")
            .await
            .unwrap();
        let (user, _utok, _) = state
            .user_store
            .register("u@example.com", "User", "secret123", None)
            .await
            .unwrap();

        // Credit 100 tokens
        let (st, Json(_)) = admin_adjust_user_tokens(
            bearer_headers(&admin_tok),
            State(state.clone()),
            AxumPath(user.id.clone()),
            Json(AdminAdjustTokensRequest {
                amount: 100,
                action: Some("credit".to_string()),
                bucket: Some("pack".to_string()),
                reason: "Bônus de boas-vindas".to_string(),
            }),
        )
        .await;
        assert_eq!(st, StatusCode::OK);
        assert_eq!(
            get_wallet_balance(pool, &user.id).await.unwrap().total(),
            100
        );

        // Debit 40 tokens
        let (st2, Json(_)) = admin_adjust_user_tokens(
            bearer_headers(&admin_tok),
            State(state.clone()),
            AxumPath(user.id.clone()),
            Json(AdminAdjustTokensRequest {
                amount: 40,
                action: Some("debit".to_string()),
                bucket: None,
                reason: "Estorno de pacote".to_string(),
            }),
        )
        .await;
        assert_eq!(st2, StatusCode::OK);
        assert_eq!(
            get_wallet_balance(pool, &user.id).await.unwrap().total(),
            60
        );

        // Verify ledger recorded reason
        let entries = get_user_ledger(pool, &user.id, 10, 0).await.unwrap();
        assert_eq!(entries.len(), 2);
        assert!(entries[0]
            .metadata_json
            .as_deref()
            .unwrap_or("")
            .contains("Estorno de pacote"));

        // List users enriched with tokens
        let (st_list, Json(list_body)) =
            admin_list_users(bearer_headers(&admin_tok), State(state.clone())).await;
        assert_eq!(st_list, StatusCode::OK);
        let found_u = list_body["users"]
            .as_array()
            .unwrap()
            .iter()
            .find(|x| x["id"] == user.id)
            .unwrap();
        assert_eq!(found_u["tokens"]["total_balance"], 60);

        // Self-delete blocked
        let (st_self, _) = admin_delete_user(
            bearer_headers(&admin_tok),
            State(state.clone()),
            AxumPath(admin.id.clone()),
        )
        .await;
        assert_eq!(st_self, StatusCode::BAD_REQUEST);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_admin_campaign_path_traversal_rejected() {
        let dir = format!("/tmp/rpg_admin_camp_{}", uuid::Uuid::new_v4());
        let state = make_test_state(&dir, false).await;
        let (_admin, admin_tok) = state
            .user_store
            .login_admin("admin@rpg.local", "admin123")
            .await
            .unwrap();

        let (st, _) = admin_get_campaign(
            bearer_headers(&admin_tok),
            State(state.clone()),
            AxumPath("../users".to_string()),
        )
        .await;
        assert_eq!(st, StatusCode::BAD_REQUEST);

        let (st_del, _) = admin_delete_campaign(
            bearer_headers(&admin_tok),
            State(state),
            AxumPath("../../etc".to_string()),
        )
        .await;
        assert_eq!(st_del, StatusCode::BAD_REQUEST);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_admin_audit_log_read_last_100() {
        let path = format!("/tmp/rpg_admin_audit_{}.jsonl", uuid::Uuid::new_v4());
        let admin = UserPublic {
            id: "adm-1".to_string(),
            email: "admin@rpg.local".to_string(),
            name: "Admin".to_string(),
            role: "admin".to_string(),
            plan: "host_pro".to_string(),
            email_verified: true,
            preferred_locale: "pt".to_string(),
            suspended: false,
            created_at: "2026-01-01T00:00:00Z".to_string(),
        };

        for i in 0..110 {
            append_admin_audit_to(&path, &admin, "TEST_ACTION", &format!("t-{}", i), json!({ "i": i }));
        }

        let entries = read_admin_audit_from(&path, 100);
        assert_eq!(entries.len(), 100);
        // Most recent first
        assert_eq!(entries[0]["target_id"], "t-109");
        assert_eq!(entries[99]["target_id"], "t-10");

        let _ = std::fs::remove_file(&path);
    }
}
