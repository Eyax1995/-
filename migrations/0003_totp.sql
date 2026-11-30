-- التحقق بخطوتين (TOTP) ورموز الاسترداد
ALTER TABLE owner ADD COLUMN totp_secret TEXT;
ALTER TABLE owner ADD COLUMN totp_on INTEGER NOT NULL DEFAULT 0;
ALTER TABLE owner ADD COLUMN totp_step INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS recovery_codes (
  code_hash TEXT PRIMARY KEY,
  used_at TEXT
);

-- خزنة مفاتيح المزوّدين: تُحفظ مشفّرة ولا تُقرأ من الواجهة بعد حفظها
CREATE TABLE IF NOT EXISTS vault (
  name TEXT PRIMARY KEY,
  sealed TEXT NOT NULL,
  hint TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
