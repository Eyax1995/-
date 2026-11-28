// الهوكات الصادرة: كل حدث يُكتب في السجل (feed) يُرسل موقّعاً إلى الروابط المشتركة.
// تسليم بأفضل جهد ومرة على الأقل: المستقبِل يميّز التكرار برقم الحدث.
import { hmacHex } from './core.js';

const BATCH = 25;

// روابط https عامة فقط: لا عناوين IP ولا أسماء داخلية
export function publicHttpsUrl(value) {
  let u;
  try { u = new URL(String(value || '').trim()); } catch { return null; }
  const h = u.hostname.toLowerCase();
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || h.startsWith('[')) return null;
  if (/(^|\.)(localhost|local|internal|lan|home|corp|test|invalid)$/.test(h)) return null;
  return u.toString();
}

export const matches = (events, kind) => events === '*'
  || events.split(',').some((e) => e === kind || (e.endsWith('.*') && kind.startsWith(e.slice(0, -1))));

export async function dispatch(db, send = fetch) {
  const hooks = (await db.prepare('SELECT * FROM out_hooks WHERE enabled = 1').all()).results;
  const cur = await db.prepare("SELECT value FROM settings WHERE key = 'hook_cursor'").first();
  const last = await db.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM feed').first();
  const from = cur ? Number(cur.value) : last.id;       // أول تشغيل: يبدأ من الآن، لا من التاريخ كله
  const save = (id) => db.prepare(
    "INSERT INTO settings (key, value) VALUES ('hook_cursor', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(String(id)).run();
  if (!hooks.length) { if (!cur || from !== last.id) await save(last.id); return 0; }

  const events = (await db.prepare('SELECT * FROM feed WHERE id > ? ORDER BY id LIMIT ?').bind(from, BATCH).all()).results;
  if (!events.length) { if (!cur) await save(from); return 0; }
  await save(events.at(-1).id);                         // يتقدم المؤشر قبل الإرسال: لا إعادة عند تعثر مستقبِل

  let sent = 0;
  for (const hook of hooks) {
    let status = 0; let ok = true; let any = false;
    for (const ev of events) {
      if (!matches(hook.events, ev.kind)) continue;
      any = true;
      const body = JSON.stringify({ id: ev.id, event: ev.kind, at: ev.at, actor: ev.actor, text: ev.text, ref: ev.ref });
      try {
        const res = await send(hook.url, {
          method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(6000),
          headers: {
            'content-type': 'application/json', 'user-agent': 'eyax-os-hooks',
            'x-eyax-event': ev.kind, 'x-eyax-signature': `sha256=${await hmacHex(hook.secret, body)}`,
          },
          body,
        });
        status = res.status; ok = res.status >= 200 && res.status < 300;
      } catch { status = 0; ok = false; }
      if (!ok) break;
      sent++;
    }
    if (!any) continue;
    // عشرون إخفاقاً متتالياً توقف الهوك حتى يعيد المالك تفعيله
    await db.prepare(
      `UPDATE out_hooks SET last_status = ?, last_at = datetime('now'), fails = ?, enabled = ? WHERE id = ?`)
      .bind(status, ok ? 0 : hook.fails + 1, !ok && hook.fails + 1 >= 20 ? 0 : 1, hook.id).run();
  }
  return sent;
}
