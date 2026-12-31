// «حياتي»: سجلات الصحة والعائلة والتقويم وجهات الاتصال والمتابعين، ومراقبة المواقع.
// كل نوع له حقول معروفة؛ ما عداها يُتجاهل. لا شيء هنا يتصل بحساب خارجي:
// الأرقام يدخلها إياد (أو تدخل لاحقاً عبر مفتاح API من الهاتف أو الساعة).
import { fail, str, optStr, oneOf, intOrNull, dateOrNull } from './core.js';
import { publicHttpsUrl } from './outhooks.js';

const T = (max = 300) => ({ t: 'text', max });
const N = (min, max) => ({ t: 'num', min, max });
const TIME = { t: 'time' };
export const KINDS = {
  health: { status: ['open'], dated: true, fields: { sleep: N(0, 24), bed: TIME, wake: TIME, workout: N(0, 1440), wtype: T(80), steps: N(0, 200000), energy: N(0, 100), weight: N(0, 500), water: N(0, 20), notes: T(2000) } },
  family: { status: ['open', 'done'], fields: { member: T(80), notes: T(2000) } },
  content: { status: ['idea', 'draft', 'scheduled', 'published'], fields: { platform: T(80), notes: T(2000) } },
  event: { status: ['open', 'done'], fields: { place: T(160), notes: T(2000) } },
  program: { status: ['open', 'done'], fields: { provider: T(160), notes: T(2000) } },
  contact: { status: ['open'], fields: { phone: T(30), email: T(160), relation: T(80), notes: T(2000) } },
  followers: { status: ['open'], dated: true, fields: { platform: T(40), handle: T(80), count: N(0, 2e9) } },
};
export const KIND_IDS = Object.keys(KINDS);
const kindOf = (k) => KINDS[k] || fail(404, 'غير موجود');

function cleanData(kind, raw, cur = {}) {
  const out = { ...cur };
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  for (const [key, f] of Object.entries(kindOf(kind).fields)) {
    if (!(key in src)) continue;
    const v = src[key];
    if (v === '' || v == null) { delete out[key]; continue; }
    if (f.t === 'num') {
      const n = Number(v);
      if (!Number.isFinite(n) || n < f.min || n > f.max) fail(400, 'قيمة رقمية خارج الحد');
      out[key] = Math.round(n * 100) / 100;
    } else if (f.t === 'time') {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v))) fail(400, 'الوقت غير صحيح');
      out[key] = String(v);
    } else out[key] = str(v, f.max);
  }
  return out;
}

const parse = (r) => ({ ...r, data: (() => { try { return JSON.parse(r.data || '{}'); } catch { return {}; } })() });

export async function listRecords(db, kind) {
  kindOf(kind);
  const rows = (await db.prepare(
    'SELECT * FROM records WHERE kind = ? ORDER BY date IS NULL, date DESC, id DESC LIMIT 400').bind(kind).all()).results;
  return rows.map(parse);
}

export async function saveRecord(db, kind, body, id) {
  const k = kindOf(kind);
  const cur = id ? await db.prepare('SELECT * FROM records WHERE id = ? AND kind = ?').bind(id, kind).first() : null;
  if (id && !cur) fail(404, 'غير موجود');
  const date = 'date' in body ? dateOrNull(body.date) : cur?.date || null;
  if (k.dated && !date) fail(400, 'التاريخ مطلوب');
  const data = cleanData(kind, body.data, cur ? parse(cur).data : {});
  let title = 'title' in body ? str(body.title, 200) : cur?.title || '';
  if (kind === 'health') title = date;
  if (kind === 'followers') title = [data.platform, data.handle].filter(Boolean).join(' ');
  if (!title) fail(400, 'العنوان مطلوب');
  if (kind === 'followers' && data.count == null) fail(400, 'العدد مطلوب');
  const status = oneOf(body.status, k.status, cur?.status || k.status[0]);
  // سجل صحي واحد لكل يوم: الإدخال الثاني يحدّث الأول
  if (kind === 'health' && !id) {
    const same = await db.prepare("SELECT * FROM records WHERE kind = 'health' AND date = ?").bind(date).first();
    if (same) return saveRecord(db, kind, body, same.id);
  }
  if (cur) {
    await db.prepare("UPDATE records SET title = ?, date = ?, status = ?, data = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(title, date, status, JSON.stringify(data), id).run();
    return id;
  }
  const r = await db.prepare('INSERT INTO records (kind, title, date, status, data) VALUES (?, ?, ?, ?, ?)')
    .bind(kind, title, date, status, JSON.stringify(data)).run();
  return r.meta.last_row_id;
}

export async function deleteRecord(db, kind, id) {
  kindOf(kind);
  const r = await db.prepare('DELETE FROM records WHERE id = ? AND kind = ?').bind(id, kind).run();
  if (!r.meta.changes) fail(404, 'غير موجود');
}

// ——— مراقبة المواقع ———
export const listSites = async (db) => (await db.prepare('SELECT * FROM sites ORDER BY id').all()).results;

export async function addSite(db, body) {
  const url = publicHttpsUrl(body.url);
  if (!url) fail(400, 'الرابط يجب أن يكون https عاماً');
  const n = await db.prepare('SELECT COUNT(*) AS n FROM sites').first();
  if (n.n >= 20) fail(400, 'الحد عشرون موقعاً');
  const name = optStr(body.name, 80) || new URL(url).hostname;
  try { await db.prepare('INSERT INTO sites (name, url) VALUES (?, ?)').bind(name, url).run(); } catch { fail(409, 'الموقع مضاف من قبل'); }
}

export async function removeSite(db, id) {
  const r = await db.prepare('DELETE FROM sites WHERE id = ?').bind(intOrNull(id)).run();
  if (!r.meta.changes) fail(404, 'غير موجود');
}

// فحص كل المواقع معاً: حالة الرد وزمنه. لا يتبع تحويلاً إلى خارج https العام
export async function checkSites(db, send = fetch) {
  const sites = await listSites(db);
  const results = await Promise.all(sites.map(async (s) => {
    const t0 = Date.now();
    try {
      const res = await send(s.url, { method: 'GET', redirect: 'follow', headers: { 'user-agent': 'EYAX-OS-monitor' }, signal: AbortSignal.timeout(8000) });
      return { id: s.id, status: res.status, ms: Date.now() - t0, ok: res.status < 400 ? 1 : 0 };
    } catch { return { id: s.id, status: 0, ms: Date.now() - t0, ok: 0 }; }
  }));
  if (results.length) {
    await db.batch(results.map((r) => db.prepare("UPDATE sites SET ok = ?, last_status = ?, last_ms = ?, last_at = datetime('now') WHERE id = ?")
      .bind(r.ok, r.status, r.ms, r.id)));
  }
  return listSites(db);
}
