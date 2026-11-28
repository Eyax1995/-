-- المرحلة الثانية: التكرار، التقارير، البحث في الويب، الهوكات الصادرة، مفاتيح API
ALTER TABLE tasks ADD COLUMN repeat TEXT CHECK (repeat IN ('daily','weekdays','weekly','monthly'));
ALTER TABLE agents ADD COLUMN web INTEGER NOT NULL DEFAULT 0;
ALTER TABLE agents ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER REFERENCES agents(id),
  run_id INTEGER REFERENCES runs(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- هوكات صادرة: كل حدث في السجل يُرسل موقّعاً إلى رابط خارجي
CREATE TABLE IF NOT EXISTS out_hooks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  secret TEXT NOT NULL,
  events TEXT NOT NULL DEFAULT '*',
  enabled INTEGER NOT NULL DEFAULT 1,
  fails INTEGER NOT NULL DEFAULT 0,
  last_status INTEGER,
  last_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- مفاتيح API: لوكلاء وأنظمة خارجية تعمل على المركز
CREATE TABLE IF NOT EXISTS api_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  scope TEXT NOT NULL DEFAULT 'read' CHECK (scope IN ('read','write')),
  last_used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
