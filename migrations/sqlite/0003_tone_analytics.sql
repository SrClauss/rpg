-- Tone & Author Voice Analytics + Training Dataset Capture (gated by RECORD_TONE_STATS)
CREATE TABLE IF NOT EXISTS tone_usage_events (
    id TEXT PRIMARY KEY NOT NULL,
    event_type TEXT NOT NULL, -- 'search' | 'select' | 'view'
    author_id TEXT,
    author_name TEXT,
    tradition TEXT,
    query_text TEXT,
    campaign_id TEXT,
    user_id TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tone_usage_events_type ON tone_usage_events(event_type);
CREATE INDEX IF NOT EXISTS idx_tone_usage_events_author ON tone_usage_events(author_id);
CREATE INDEX IF NOT EXISTS idx_tone_usage_events_created ON tone_usage_events(created_at);

CREATE TABLE IF NOT EXISTS tone_usage_stats (
    author_id TEXT PRIMARY KEY NOT NULL,
    author_name TEXT NOT NULL,
    tradition TEXT NOT NULL,
    select_count INTEGER NOT NULL DEFAULT 0,
    last_selected_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS training_samples (
    id TEXT PRIMARY KEY NOT NULL,
    campaign_id TEXT,
    user_id TEXT,
    author_id TEXT,
    tradition TEXT,
    input_context TEXT NOT NULL,
    output_text TEXT NOT NULL,
    metadata_json TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_training_samples_author ON training_samples(author_id);
CREATE INDEX IF NOT EXISTS idx_training_samples_campaign ON training_samples(campaign_id);
