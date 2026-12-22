use chrono::Utc;
use serde::{Deserialize, Serialize};
use sqlx::{SqliteConnection, SqlitePool};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WalletBalance {
    pub starter_balance: i64,
    pub sub_balance: i64,
    pub pack_balance: i64,
}

impl WalletBalance {
    pub fn total(&self) -> i64 {
        self.starter_balance + self.sub_balance + self.pack_balance
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct TokenReservation {
    pub reservation_id: String,
    pub user_id: String,
    pub starter_delta: i64,
    pub sub_delta: i64,
    pub pack_delta: i64,
    pub total_cost: i64,
}

pub struct TokenPricingPolicy;

impl TokenPricingPolicy {
    pub const STARTER_GRANT: i64 = 25;
    pub const CREATE_CAMPAIGN_FULL: i64 = 8;
    pub const CREATE_CAMPAIGN_SHELL: i64 = 0;
    pub const REFINE_PREMISE: i64 = 2;
    pub const GENERATE_STORY: i64 = 8;
    pub const START_SCENE: i64 = 3;
    pub const RESOLVE_SCENE: i64 = 2;
    pub const TURN_STANDARD: i64 = 1;
    pub const TURN_DOBRADINHA: i64 = 2;
    pub const VILLAGE_GENERATE: i64 = 4;
    pub const NPC_TALK: i64 = 1;
    pub const HOMEBREW_TDD: i64 = 3;
    pub const BABEL_TRANSLATE: i64 = 1;
}

#[derive(Debug, PartialEq, Eq)]
pub enum LedgerError {
    InsufficientTokens { required: i64, available: i64 },
    ReservationNotFound,
    Database(String),
}

impl From<sqlx::Error> for LedgerError {
    fn from(err: sqlx::Error) -> Self {
        LedgerError::Database(err.to_string())
    }
}

async fn ensure_wallet_tx(conn: &mut SqliteConnection, user_id: &str) -> Result<(), sqlx::Error> {
    let now = Utc::now().to_rfc3339();
    sqlx::query(
        "INSERT OR IGNORE INTO token_wallets (user_id, starter_balance, sub_balance, pack_balance, updated_at)
         VALUES (?, 0, 0, 0, ?)",
    )
    .bind(user_id)
    .bind(&now)
    .execute(conn)
    .await?;
    Ok(())
}

pub async fn get_wallet_balance(pool: &SqlitePool, user_id: &str) -> Result<WalletBalance, LedgerError> {
    let mut conn = pool.acquire().await?;
    ensure_wallet_tx(&mut conn, user_id).await?;
    let row: (i64, i64, i64) = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance FROM token_wallets WHERE user_id = ?",
    )
    .bind(user_id)
    .fetch_one(&mut *conn)
    .await?;

    Ok(WalletBalance {
        starter_balance: row.0,
        sub_balance: row.1,
        pack_balance: row.2,
    })
}

/// Reserva tokens atomicamente (starter -> sub -> pack) usando BEGIN IMMEDIATE no SQLite WAL.
pub async fn reserve_tokens(
    pool: &SqlitePool,
    user_id: &str,
    cost: i64,
    action_type: &str,
) -> Result<TokenReservation, LedgerError> {
    let mut tx = pool.begin().await?;
    ensure_wallet_tx(&mut tx, user_id).await?;

    let (starter, sub, pack): (i64, i64, i64) = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance FROM token_wallets WHERE user_id = ?",
    )
    .bind(user_id)
    .fetch_one(&mut *tx)
    .await?;

    let total = starter + sub + pack;
    if total < cost {
        return Err(LedgerError::InsufficientTokens {
            required: cost,
            available: total,
        });
    }

    let mut rem = cost;
    let take_starter = rem.min(starter);
    rem -= take_starter;
    let take_sub = rem.min(sub);
    rem -= take_sub;
    let take_pack = rem;

    let now = Utc::now().to_rfc3339();
    let expires_at = (Utc::now() + chrono::Duration::seconds(120)).to_rfc3339();
    let reservation_id = Uuid::new_v4().to_string();
    let new_total = total - cost;

    sqlx::query(
        "UPDATE token_wallets
         SET starter_balance = starter_balance - ?,
             sub_balance = sub_balance - ?,
             pack_balance = pack_balance - ?,
             updated_at = ?
         WHERE user_id = ?",
    )
    .bind(take_starter)
    .bind(take_sub)
    .bind(take_pack)
    .bind(&now)
    .bind(user_id)
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO token_ledger
         (id, user_id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, expires_at, metadata_json, created_at)
         VALUES (?, ?, 'TOKEN_RESERVE', ?, ?, ?, ?, ?, 'RESERVED', ?, ?, ?)",
    )
    .bind(&reservation_id)
    .bind(user_id)
    .bind(-take_starter)
    .bind(-take_sub)
    .bind(-take_pack)
    .bind(-cost)
    .bind(new_total)
    .bind(&expires_at)
    .bind(serde_json::json!({ "action_type": action_type }).to_string())
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    sync_wallet_to_firestore(pool, user_id).await;

    Ok(TokenReservation {
        reservation_id,
        user_id: user_id.to_string(),
        starter_delta: -take_starter,
        sub_delta: -take_sub,
        pack_delta: -take_pack,
        total_cost: cost,
    })
}

pub async fn commit_reservation(pool: &SqlitePool, reservation_id: &str) -> Result<(), LedgerError> {
    let res = sqlx::query(
        "UPDATE token_ledger SET status = 'COMMITTED' WHERE id = ? AND status = 'RESERVED'",
    )
    .bind(reservation_id)
    .execute(pool)
    .await?;
    if res.rows_affected() == 0 {
        return Err(LedgerError::ReservationNotFound);
    }
    Ok(())
}

/// Estorna exatamente os mesmos buckets (starter, sub, pack) da reserva original.
pub async fn refund_reservation(pool: &SqlitePool, reservation_id: &str) -> Result<(), LedgerError> {
    let mut tx = pool.begin().await?;
    let row: Option<(String, i64, i64, i64, i64)> = sqlx::query_as(
        "SELECT user_id, starter_delta, sub_delta, pack_delta, total_delta
         FROM token_ledger WHERE id = ? AND status = 'RESERVED'",
    )
    .bind(reservation_id)
    .fetch_optional(&mut *tx)
    .await?;

    let (user_id, s_delta, sub_delta, p_delta, t_delta) = match row {
        Some(r) => r,
        None => return Err(LedgerError::ReservationNotFound),
    };

    let now = Utc::now().to_rfc3339();
    sqlx::query(
        "UPDATE token_wallets
         SET starter_balance = starter_balance + ?,
             sub_balance = sub_balance + ?,
             pack_balance = pack_balance + ?,
             updated_at = ?
         WHERE user_id = ?",
    )
    .bind(-s_delta)
    .bind(-sub_delta)
    .bind(-p_delta)
    .bind(&now)
    .bind(&user_id)
    .execute(&mut *tx)
    .await?;

    sqlx::query("UPDATE token_ledger SET status = 'REFUNDED' WHERE id = ?")
        .bind(reservation_id)
        .execute(&mut *tx)
        .await?;

    let (s, sub, p): (i64, i64, i64) = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance FROM token_wallets WHERE user_id = ?",
    )
    .bind(&user_id)
    .fetch_one(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO token_ledger
         (id, user_id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, reference_id, created_at)
         VALUES (?, ?, 'TOKEN_REFUND', ?, ?, ?, ?, ?, 'COMMITTED', ?, ?)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(&user_id)
    .bind(-s_delta)
    .bind(-sub_delta)
    .bind(-p_delta)
    .bind(-t_delta)
    .bind(s + sub + p)
    .bind(reservation_id)
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    sync_wallet_to_firestore(pool, &user_id).await;
    Ok(())
}

pub async fn credit_pack(
    pool: &SqlitePool,
    user_id: &str,
    tokens: i64,
    idempotency_key: &str,
) -> Result<(), LedgerError> {
    let mut tx = pool.begin().await?;
    ensure_wallet_tx(&mut tx, user_id).await?;

    let existing: Option<(String,)> =
        sqlx::query_as("SELECT id FROM token_ledger WHERE idempotency_key = ?")
            .bind(idempotency_key)
            .fetch_optional(&mut *tx)
            .await?;
    if existing.is_some() {
        return Ok(());
    }

    let now = Utc::now().to_rfc3339();
    sqlx::query(
        "UPDATE token_wallets SET pack_balance = pack_balance + ?, updated_at = ? WHERE user_id = ?",
    )
    .bind(tokens)
    .bind(&now)
    .bind(user_id)
    .execute(&mut *tx)
    .await?;

    let (s, sub, p): (i64, i64, i64) = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance FROM token_wallets WHERE user_id = ?",
    )
    .bind(user_id)
    .fetch_one(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO token_ledger
         (id, user_id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, idempotency_key, created_at)
         VALUES (?, ?, 'PACK_PURCHASE', 0, 0, ?, ?, ?, 'COMMITTED', ?, ?)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(user_id)
    .bind(tokens)
    .bind(tokens)
    .bind(s + sub + p)
    .bind(idempotency_key)
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    sync_wallet_to_firestore(pool, user_id).await;
    Ok(())
}

/// Estorna uma contribuição de Vaquinha exatamente nos mesmos buckets (`starter`, `sub`, `pack`)
/// sem poluir `PACK_PURCHASE` nem converter tokens gratuitos/expiráveis em saldo permanente.
pub async fn refund_vaquinha_tokens(
    pool: &SqlitePool,
    user_id: &str,
    starter_tokens: i64,
    sub_tokens: i64,
    pack_tokens: i64,
    idempotency_key: &str,
    reason: &str,
) -> Result<(), LedgerError> {
    let total = starter_tokens + sub_tokens + pack_tokens;
    if total <= 0 {
        return Ok(());
    }

    let mut tx = pool.begin().await?;
    ensure_wallet_tx(&mut tx, user_id).await?;

    let existing: Option<(String,)> =
        sqlx::query_as("SELECT id FROM token_ledger WHERE idempotency_key = ?")
            .bind(idempotency_key)
            .fetch_optional(&mut *tx)
            .await?;
    if existing.is_some() {
        return Ok(());
    }

    let now = Utc::now().to_rfc3339();
    sqlx::query(
        "UPDATE token_wallets
         SET starter_balance = starter_balance + ?,
             sub_balance = sub_balance + ?,
             pack_balance = pack_balance + ?,
             updated_at = ?
         WHERE user_id = ?",
    )
    .bind(starter_tokens)
    .bind(sub_tokens)
    .bind(pack_tokens)
    .bind(&now)
    .bind(user_id)
    .execute(&mut *tx)
    .await?;

    let (s, sub, p): (i64, i64, i64) = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance FROM token_wallets WHERE user_id = ?",
    )
    .bind(user_id)
    .fetch_one(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO token_ledger
         (id, user_id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, idempotency_key, metadata_json, created_at)
         VALUES (?, ?, 'VAQUINHA_REFUND', ?, ?, ?, ?, ?, 'COMMITTED', ?, ?, ?)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(user_id)
    .bind(starter_tokens)
    .bind(sub_tokens)
    .bind(pack_tokens)
    .bind(total)
    .bind(s + sub + p)
    .bind(idempotency_key)
    .bind(serde_json::json!({ "reason": reason }).to_string())
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    sync_wallet_to_firestore(pool, user_id).await;
    Ok(())
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LedgerEntry {
    pub id: String,
    pub entry_type: String,
    pub starter_delta: i64,
    pub sub_delta: i64,
    pub pack_delta: i64,
    pub total_delta: i64,
    pub balance_after: i64,
    pub status: String,
    pub metadata_json: Option<String>,
    pub created_at: String,
}

/// Credita os 25 Mission Tokens iniciais (Starter Grant) de forma idempotente após verificação de e-mail.
/// Retorna Ok(true) se creditou agora, Ok(false) se já havia sido creditado anteriormente.
pub async fn grant_starter_tokens(pool: &SqlitePool, user_id: &str) -> Result<bool, LedgerError> {
    let idempotency_key = format!("starter_grant_{user_id}");
    let mut tx = pool.begin().await?;
    ensure_wallet_tx(&mut tx, user_id).await?;

    let existing: Option<(String,)> =
        sqlx::query_as("SELECT id FROM token_ledger WHERE idempotency_key = ?")
            .bind(&idempotency_key)
            .fetch_optional(&mut *tx)
            .await?;
    if existing.is_some() {
        return Ok(false);
    }

    let grant = TokenPricingPolicy::STARTER_GRANT;
    let now = Utc::now().to_rfc3339();
    sqlx::query(
        "UPDATE token_wallets SET starter_balance = starter_balance + ?, updated_at = ? WHERE user_id = ?",
    )
    .bind(grant)
    .bind(&now)
    .bind(user_id)
    .execute(&mut *tx)
    .await?;

    let (s, sub, p): (i64, i64, i64) = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance FROM token_wallets WHERE user_id = ?",
    )
    .bind(user_id)
    .fetch_one(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO token_ledger
         (id, user_id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, idempotency_key, metadata_json, created_at)
         VALUES (?, ?, 'STARTER_GRANT', ?, 0, 0, ?, ?, 'COMMITTED', ?, ?, ?)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(user_id)
    .bind(grant)
    .bind(grant)
    .bind(s + sub + p)
    .bind(&idempotency_key)
    .bind(serde_json::json!({ "reason": "email_verified_starter_grant" }).to_string())
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    sync_wallet_to_firestore(pool, user_id).await;
    Ok(true)
}

pub async fn get_user_ledger(
    pool: &SqlitePool,
    user_id: &str,
    limit: i64,
    offset: i64,
) -> Result<Vec<LedgerEntry>, LedgerError> {
    let rows: Vec<(String, String, i64, i64, i64, i64, i64, String, Option<String>, String)> =
        sqlx::query_as(
            "SELECT id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, metadata_json, created_at
             FROM token_ledger
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT ? OFFSET ?",
        )
        .bind(user_id)
        .bind(limit.clamp(1, 100))
        .bind(offset.max(0))
        .fetch_all(pool)
        .await?;

    Ok(rows
        .into_iter()
        .map(
            |(
                id,
                entry_type,
                starter_delta,
                sub_delta,
                pack_delta,
                total_delta,
                balance_after,
                status,
                metadata_json,
                created_at,
            )| LedgerEntry {
                id,
                entry_type,
                starter_delta,
                sub_delta,
                pack_delta,
                total_delta,
                balance_after,
                status,
                metadata_json,
                created_at,
            },
        )
        .collect())
}

/// Ajuste administrativo atômico de tokens (crédito, débito ou estorno) com motivo registrado no ledger.
pub async fn admin_adjust_tokens(
    pool: &SqlitePool,
    user_id: &str,
    amount: i64,
    action: &str,
    bucket: Option<&str>,
    reason: &str,
    admin_id: &str,
) -> Result<WalletBalance, LedgerError> {
    if amount == 0 {
        return Err(LedgerError::Database("Amount must be non-zero".to_string()));
    }
    let abs_amount = amount.abs();

    let mut tx = pool.begin().await?;
    ensure_wallet_tx(&mut tx, user_id).await?;

    let (starter, sub, pack): (i64, i64, i64) = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance FROM token_wallets WHERE user_id = ?",
    )
    .bind(user_id)
    .fetch_one(&mut *tx)
    .await?;

    let (entry_type, s_delta, sub_delta, p_delta) = match action {
        "debit" => {
            let total = starter + sub + pack;
            if total < abs_amount {
                return Err(LedgerError::InsufficientTokens {
                    required: abs_amount,
                    available: total,
                });
            }
            match bucket {
                Some("starter") => {
                    if starter < abs_amount {
                        return Err(LedgerError::InsufficientTokens {
                            required: abs_amount,
                            available: starter,
                        });
                    }
                    ("ADMIN_DEBIT", -abs_amount, 0, 0)
                }
                Some("sub") => {
                    if sub < abs_amount {
                        return Err(LedgerError::InsufficientTokens {
                            required: abs_amount,
                            available: sub,
                        });
                    }
                    ("ADMIN_DEBIT", 0, -abs_amount, 0)
                }
                Some("pack") => {
                    if pack < abs_amount {
                        return Err(LedgerError::InsufficientTokens {
                            required: abs_amount,
                            available: pack,
                        });
                    }
                    ("ADMIN_DEBIT", 0, 0, -abs_amount)
                }
                _ => {
                    // Dedução em cascata: starter -> sub -> pack
                    let mut rem = abs_amount;
                    let take_s = rem.min(starter);
                    rem -= take_s;
                    let take_sub = rem.min(sub);
                    rem -= take_sub;
                    let take_p = rem;
                    ("ADMIN_DEBIT", -take_s, -take_sub, -take_p)
                }
            }
        }
        "refund" => match bucket.unwrap_or("pack") {
            "starter" => ("ADMIN_REFUND", abs_amount, 0, 0),
            "sub" => ("ADMIN_REFUND", 0, abs_amount, 0),
            _ => ("ADMIN_REFUND", 0, 0, abs_amount),
        },
        _ => match bucket.unwrap_or("pack") {
            "starter" => ("ADMIN_CREDIT", abs_amount, 0, 0),
            "sub" => ("ADMIN_CREDIT", 0, abs_amount, 0),
            _ => ("ADMIN_CREDIT", 0, 0, abs_amount),
        },
    };

    let total_delta = s_delta + sub_delta + p_delta;
    let new_starter = starter + s_delta;
    let new_sub = sub + sub_delta;
    let new_pack = pack + p_delta;
    let new_total = new_starter + new_sub + new_pack;
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        "UPDATE token_wallets
         SET starter_balance = ?, sub_balance = ?, pack_balance = ?, updated_at = ?
         WHERE user_id = ?",
    )
    .bind(new_starter)
    .bind(new_sub)
    .bind(new_pack)
    .bind(&now)
    .bind(user_id)
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO token_ledger
         (id, user_id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, metadata_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'COMMITTED', ?, ?)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(user_id)
    .bind(entry_type)
    .bind(s_delta)
    .bind(sub_delta)
    .bind(p_delta)
    .bind(total_delta)
    .bind(new_total)
    .bind(
        serde_json::json!({
            "reason": reason,
            "admin_id": admin_id,
            "action": action,
            "bucket": bucket.unwrap_or("auto"),
        })
        .to_string(),
    )
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    sync_wallet_to_firestore(pool, user_id).await;

    Ok(WalletBalance {
        starter_balance: new_starter,
        sub_balance: new_sub,
        pack_balance: new_pack,
    })
}

/// Espelha a carteira de tokens e as últimas movimentações do usuário no Firestore (`token_wallets/{user_id}`).
pub async fn sync_wallet_to_firestore(pool: &SqlitePool, user_id: &str) {
    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_firestore_enabled() {
        return;
    }

    let wallet: Option<(i64, i64, i64, String)> = sqlx::query_as(
        "SELECT starter_balance, sub_balance, pack_balance, updated_at \
         FROM token_wallets WHERE user_id = ?",
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
    .unwrap_or(None);

    let Some((starter_balance, sub_balance, pack_balance, updated_at)) = wallet else {
        return;
    };

    let ledger_rows: Vec<(String, String, i64, i64, i64, i64, i64, String, Option<String>, Option<String>, String)> =
        sqlx::query_as(
            "SELECT id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, reference_id, metadata_json, created_at \
             FROM token_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 100",
        )
        .bind(user_id)
        .fetch_all(pool)
        .await
        .unwrap_or_default();

    let entries: Vec<serde_json::Value> = ledger_rows
        .into_iter()
        .map(
            |(id, entry_type, s, sub, p, total, bal_after, status, ref_id, meta, created_at)| {
                serde_json::json!({
                    "id": id,
                    "entry_type": entry_type,
                    "starter_delta": s,
                    "sub_delta": sub,
                    "pack_delta": p,
                    "total_delta": total,
                    "balance_after": bal_after,
                    "status": status,
                    "reference_id": ref_id,
                    "metadata_json": meta,
                    "created_at": created_at,
                })
            },
        )
        .collect();

    let payload = serde_json::json!({
        "user_id": user_id,
        "starter_balance": starter_balance,
        "sub_balance": sub_balance,
        "pack_balance": pack_balance,
        "updated_at": updated_at,
        "ledger": entries,
    });

    if let Err(err) = fb.firestore_set_json("token_wallets", user_id, &payload).await {
        eprintln!(">>> [BILLING:FIRESTORE] Falha ao sincronizar carteira de {user_id}: {err}");
    }
}

/// Restaura carteiras de tokens e extrato do Firestore para o SQLite local no boot do servidor.
pub async fn hydrate_billing_from_firestore(pool: &SqlitePool) {
    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_firestore_enabled() {
        return;
    }
    match fb.firestore_list_json("token_wallets").await {
        Ok(docs) => {
            let mut wallets_loaded = 0usize;
            for (doc_id, val) in docs {
                let user_id = val["user_id"].as_str().unwrap_or(&doc_id);
                let starter = val["starter_balance"].as_i64().unwrap_or(0);
                let sub = val["sub_balance"].as_i64().unwrap_or(0);
                let pack = val["pack_balance"].as_i64().unwrap_or(0);
                let updated_at = val["updated_at"].as_str().unwrap_or("");

                if sqlx::query(
                    "INSERT OR REPLACE INTO token_wallets \
                     (user_id, starter_balance, sub_balance, pack_balance, updated_at) \
                     VALUES (?, ?, ?, ?, ?)",
                )
                .bind(user_id)
                .bind(starter)
                .bind(sub)
                .bind(pack)
                .bind(updated_at)
                .execute(pool)
                .await
                .is_ok()
                {
                    wallets_loaded += 1;
                }

                if let Some(entries) = val["ledger"].as_array() {
                    for e in entries {
                        let Some(id) = e["id"].as_str() else { continue };
                        let entry_type = e["entry_type"].as_str().unwrap_or("UNKNOWN");
                        let _ = sqlx::query(
                            "INSERT OR IGNORE INTO token_ledger \
                             (id, user_id, entry_type, starter_delta, sub_delta, pack_delta, total_delta, balance_after, status, reference_id, metadata_json, created_at) \
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        )
                        .bind(id)
                        .bind(user_id)
                        .bind(entry_type)
                        .bind(e["starter_delta"].as_i64().unwrap_or(0))
                        .bind(e["sub_delta"].as_i64().unwrap_or(0))
                        .bind(e["pack_delta"].as_i64().unwrap_or(0))
                        .bind(e["total_delta"].as_i64().unwrap_or(0))
                        .bind(e["balance_after"].as_i64().unwrap_or(0))
                        .bind(e["status"].as_str().unwrap_or("COMMITTED"))
                        .bind(e["reference_id"].as_str())
                        .bind(e["metadata_json"].as_str())
                        .bind(e["created_at"].as_str().unwrap_or(""))
                        .execute(pool)
                        .await;
                    }
                }
            }
            println!(">>> [BILLING:FIRESTORE] {wallets_loaded} carteira(s) de tokens restaurada(s) do Firestore.");
        }
        Err(err) => {
            eprintln!(">>> [BILLING:FIRESTORE] Erro ao hidratar carteiras: {err}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::init_sqlite_pool;

    #[tokio::test]
    async fn test_split_bucket_reserve_and_exact_refund() {
        let pool = init_sqlite_pool("sqlite::memory:").await.unwrap();
        let uid = "user_split_1";
        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO token_wallets (user_id, starter_balance, sub_balance, pack_balance, updated_at)
             VALUES (?, 2, 4, 10, ?)",
        )
        .bind(uid)
        .bind(&now)
        .execute(&pool)
        .await
        .unwrap();

        let res = reserve_tokens(&pool, uid, 8, "generate_story").await.unwrap();
        assert_eq!((res.starter_delta, res.sub_delta, res.pack_delta), (-2, -4, -2));

        let mid = get_wallet_balance(&pool, uid).await.unwrap();
        assert_eq!((mid.starter_balance, mid.sub_balance, mid.pack_balance), (0, 0, 8));

        refund_reservation(&pool, &res.reservation_id).await.unwrap();
        let after = get_wallet_balance(&pool, uid).await.unwrap();
        assert_eq!((after.starter_balance, after.sub_balance, after.pack_balance), (2, 4, 10));
    }

    #[tokio::test]
    async fn test_credit_pack_idempotency() {
        let pool = init_sqlite_pool("sqlite::memory:").await.unwrap();
        let uid = "user_pack_1";
        credit_pack(&pool, uid, 500, "evt_123").await.unwrap();
        credit_pack(&pool, uid, 500, "evt_123").await.unwrap();
        let bal = get_wallet_balance(&pool, uid).await.unwrap();
        assert_eq!(bal.pack_balance, 500);
    }
}
