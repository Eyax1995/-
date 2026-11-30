-- منشورات منصات التواصل (المحرّك: Zernio)
CREATE TABLE IF NOT EXISTS social_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  caption TEXT,
  media TEXT NOT NULL DEFAULT '[]',
  targets TEXT NOT NULL DEFAULT '[]',
  scheduled_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  provider_post_id TEXT,
  results TEXT,
  error TEXT,
  created_by TEXT NOT NULL DEFAULT 'owner',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_social_posts ON social_posts (status, scheduled_at);
