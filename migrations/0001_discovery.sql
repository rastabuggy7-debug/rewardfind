CREATE TABLE IF NOT EXISTS candidates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  host TEXT NOT NULL UNIQUE,
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  reviewed_at TEXT,
  review_note TEXT
);
CREATE TABLE IF NOT EXISTS dynamic_providers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  host TEXT NOT NULL UNIQUE,
  website TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'under_review' CHECK(status IN ('verified','temporarily_unavailable','under_review','discontinued')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS provider_checks (
  provider_id TEXT PRIMARY KEY,
  host TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unknown',
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  consecutive_successes INTEGER NOT NULL DEFAULT 0,
  checked_at TEXT,
  http_status INTEGER,
  detail TEXT
);
CREATE TABLE IF NOT EXISTS monitor_cursor (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  next_index INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO monitor_cursor (id, next_index) VALUES (1, 0);
CREATE INDEX IF NOT EXISTS idx_candidates_status ON candidates(status, submitted_at);

CREATE TABLE IF NOT EXISTS submission_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0
);
