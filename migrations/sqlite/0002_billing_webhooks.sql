-- Phase 4 & 5: Webhooks, Admin Audit & Multi-Bucket Token Ledger / Stripe Billing
CREATE TABLE IF NOT EXISTS campaign_webhooks (
    id TEXT PRIMARY KEY NOT NULL,
    campaign_id TEXT NOT NULL,
    url TEXT NOT NULL,
    secret TEXT NOT NULL,
    events_json TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id TEXT PRIMARY KEY NOT NULL,
    webhook_id TEXT NOT NULL REFERENCES campaign_webhooks(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    event_seq INTEGER NOT NULL,
    status_code INTEGER,
    attempt INTEGER NOT NULL DEFAULT 1,
    error_message TEXT,
    delivered_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id TEXT PRIMARY KEY NOT NULL,
    admin_user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    target_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    metadata_json TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS token_wallets (
    user_id TEXT PRIMARY KEY NOT NULL,
    starter_balance INTEGER NOT NULL DEFAULT 0,
    sub_balance INTEGER NOT NULL DEFAULT 0,
    pack_balance INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS token_ledger (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    entry_type TEXT NOT NULL,
    starter_delta INTEGER NOT NULL DEFAULT 0,
    sub_delta INTEGER NOT NULL DEFAULT 0,
    pack_delta INTEGER NOT NULL DEFAULT 0,
    total_delta INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    status TEXT NOT NULL,
    expires_at TEXT,
    stripe_payment_intent_id TEXT,
    amount_cents INTEGER,
    idempotency_key TEXT UNIQUE,
    reference_id TEXT,
    metadata_json TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    stripe_subscription_id TEXT UNIQUE NOT NULL,
    billing_interval TEXT NOT NULL,
    status TEXT NOT NULL,
    current_period_start TEXT NOT NULL,
    current_period_end TEXT NOT NULL,
    cycles_granted INTEGER NOT NULL DEFAULT 0,
    next_grant_at TEXT,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stripe_events (
    event_id TEXT PRIMARY KEY NOT NULL,
    event_type TEXT NOT NULL,
    payload_hash TEXT NOT NULL,
    processed_at TEXT NOT NULL
);
