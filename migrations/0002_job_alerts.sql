-- JobSyna email job-alert subscriptions and delivery tracking
CREATE TABLE IF NOT EXISTS job_alert_subscriptions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  country TEXT NOT NULL DEFAULT '',
  keywords TEXT NOT NULL DEFAULT '',
  verify_token_hash TEXT NOT NULL,
  unsubscribe_token_hash TEXT NOT NULL,
  verified_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_sent_at TEXT,
  unsubscribe_token TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_job_alert_verified ON job_alert_subscriptions(verified_at);
CREATE TABLE IF NOT EXISTS job_alert_deliveries (
  id TEXT PRIMARY KEY,
  subscription_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  provider_id TEXT,
  UNIQUE(subscription_id, job_id)
);
