CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  category TEXT NOT NULL,
  work_type TEXT NOT NULL,
  location TEXT DEFAULT '',
  eligible_countries TEXT NOT NULL,
  description TEXT DEFAULT '',
  apply_url TEXT NOT NULL,
  source_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_review',
  last_checked TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_jobs_status_created ON jobs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);