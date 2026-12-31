-- «حياتي»: الصحة والعائلة والتقويم وجهات الاتصال والمتابعون في جدول واحد مرن، ومراقبة المواقع
CREATE TABLE IF NOT EXISTS records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('health','family','content','event','program','contact','followers')),
  title TEXT NOT NULL,
  date TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  data TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_records_kind ON records (kind, date);

CREATE TABLE IF NOT EXISTS sites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  ok INTEGER,
  last_status INTEGER,
  last_ms INTEGER,
  last_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
