-- حسابات Google المربوطة (رمز التحديث مشفّر) + أنواع مقترحات خارجية
CREATE TABLE IF NOT EXISTS google_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  label TEXT,
  space_id INTEGER REFERENCES spaces(id),
  refresh_sealed TEXT NOT NULL,
  access_sealed TEXT,
  access_exp INTEGER NOT NULL DEFAULT 0,
  scopes TEXT,
  status TEXT NOT NULL DEFAULT 'ok',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- إعادة بناء جدول المقترحات بلا قيد على النوع (ليقبل create_event وsend_email)
CREATE TABLE IF NOT EXISTS proposals_v2 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER REFERENCES agents(id),
  run_id INTEGER REFERENCES runs(id),
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  reason TEXT,
  dedupe TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT
);
INSERT OR IGNORE INTO proposals_v2 (id, agent_id, run_id, kind, payload, reason, dedupe, status, created_at, decided_at)
  SELECT id, agent_id, run_id, kind, payload, reason, dedupe, status, created_at, decided_at FROM proposals;
DROP TABLE proposals;
ALTER TABLE proposals_v2 RENAME TO proposals;
CREATE INDEX IF NOT EXISTS ix_proposals_status ON proposals (status, id);
