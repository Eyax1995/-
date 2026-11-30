// منصات التواصل عبر محرّك Zernio: ملف مستقل لحسابات المالك، ربط الحسابات، النشر والجدولة.
// المفتاح في الخزنة (zernio_key). لا شيء يُنشر باسم المالك من وكيل إلا بعد موافقته.
import { fail, str, optStr, dateOrNull, log } from './core.js';
import { unseal } from './totp.js';

const Z = 'https://zernio.com/api/v1';
const TZ = 'Asia/Riyadh';
export const PLATFORMS = ['instagram', 'facebook', 'tiktok', 'snapchat', 'twitter', 'youtube', 'linkedin', 'threads', 'googlebusiness', 'pinterest'];
const NEEDS_MEDIA = ['instagram', 'tiktok', 'snapchat', 'youtube', 'pinterest'];
const qs = (o) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== '') p.set(k, v); const s = p.toString(); return s ? `?${s}` : ''; };

async function key(env, db) {
  if (!env.ENC_KEY) fail(503, 'مفتاح التشفير غير مضبوط في الخادم');
  const row = await db.prepare("SELECT sealed FROM vault WHERE name = 'zernio_key'").first();
  if (!row) fail(400, 'أضف مفتاح محرّك النشر (Zernio) أولاً');
  return unseal(env.ENC_KEY, row.sealed);
}

async function z(env, db, method, path, data, headers = {}, send = fetch) {
  const init = { method, headers: { authorization: `Bearer ${await key(env, db)}`, ...headers }, signal: AbortSignal.timeout(25000) };
  if (data !== undefined) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(data); }
  let res;
  try { res = await send(`${Z}${path}`, init); } catch { fail(502, 'تعذّر الاتصال بمحرّك النشر'); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok && res.status !== 207) fail(res.status === 404 ? 404 : 502, `محرّك النشر: ${str(body.error || body.message, 300) || res.status}`);
  return body;
}

// ملف واحد لحسابات المالك لدى المحرّك، يُنشأ عند أول ربط ويُحفظ معرّفه
async function profile(env, db, create, send) {
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'zernio_profile'").first();
  if (row?.value || !create) return row?.value || null;
  const r = await z(env, db, 'POST', '/profiles', { name: 'EYAX', timezone: TZ, externalId: 'eyax-os' }, { 'Idempotency-Key': 'eyax-os-profile' }, send);
  const id = r.profile && (r.profile._id || r.profile.id);
  if (!id) fail(502, 'تعذّر إنشاء ملف الحسابات لدى محرّك النشر');
  await db.prepare("INSERT INTO settings (key, value) VALUES ('zernio_profile', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(String(id)).run();
  return String(id);
}

export async function accounts(env, db, send = fetch) {
  const pid = await profile(env, db, false, send);
  if (!pid) return [];
  const r = await z(env, db, 'GET', `/accounts${qs({ profileId: pid, excludeHidden: 'true' })}`, undefined, {}, send);
  return (r.accounts || []).map((a) => ({
    id: String(a._id || a.id || ''), platform: str(a.platform, 30), username: str(a.username, 80), name: str(a.displayName, 80),
    url: /^https:\/\//.test(a.profileUrl || '') ? a.profileUrl : null,
    active: !(a.isActive === false || a.enabled === false), reconnect: Boolean(a.needsReconnection),
  })).filter((a) => a.id);
}

export async function connectUrl(env, db, platform, backUrl, send = fetch) {
  if (!PLATFORMS.includes(platform)) fail(400, 'منصة غير مدعومة');
  const pid = await profile(env, db, true, send);
  const r = await z(env, db, 'GET', `/connect/${platform}${qs({ profileId: pid, redirect_url: backUrl, brandName: 'EYAX' })}`, undefined, {}, send);
  if (!r.authUrl) fail(502, 'لم يُرجع المحرّك رابط الربط');
  return r.authUrl;
}

export async function disconnect(env, db, accountId, send = fetch) {
  const mine = await accounts(env, db, send);
  if (!mine.some((a) => a.id === String(accountId))) fail(404, 'الحساب غير موجود');
  await z(env, db, 'DELETE', `/accounts/${encodeURIComponent(accountId)}`, undefined, {}, send);
}

const httpsUrl = (v) => { try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' ? u.toString() : null; } catch { return null; } };

// ينظّف منشوراً ويتحقق من أن أهدافه حسابات المالك فعلاً ومن شروط كل منصة
export function cleanPost(input, mine) {
  const caption = optStr(input.caption, 5000);
  const media = (Array.isArray(input.media) ? input.media : []).map((m) => ({ url: httpsUrl(m?.url ?? m), type: ['image', 'video'].includes(m?.type) ? m.type : null }))
    .filter((m) => m.url).slice(0, 10);
  const ids = [...new Set((Array.isArray(input.account_ids) ? input.account_ids : []).map(String))];
  const targets = ids.map((id) => mine.find((a) => a.id === id)).filter((a) => a && a.active && !a.reconnect)
    .map((a) => ({ account_id: a.id, platform: a.platform, username: a.username }));
  if (!targets.length) fail(400, 'اختر حساباً واحداً على الأقل من حساباتك المربوطة');
  if (targets.length !== ids.length) fail(400, 'أحد الحسابات المختارة غير مربوط أو يحتاج إعادة ربط');
  if (!caption && !media.length) fail(400, 'المنشور فارغ: أضف نصاً أو وسائط');
  const needs = targets.filter((t) => NEEDS_MEDIA.includes(t.platform));
  if (needs.length && !media.length) fail(400, `${[...new Set(needs.map((t) => t.platform))].join(' و')} تتطلب صورة أو فيديو`);
  if (targets.some((t) => t.platform === 'youtube') && !media.some((m) => m.type === 'video')) fail(400, 'يوتيوب يتطلب فيديو');
  let scheduled = null;
  if (input.scheduled_at) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input.scheduled_at) || !dateOrNull(input.scheduled_at.slice(0, 10))) fail(400, 'وقت الجدولة غير صحيح');
    // الوقت المدخل بتوقيت الرياض
    const at = Date.parse(`${input.scheduled_at}:00+03:00`);
    if (at < Date.now() + 5 * 60000) fail(400, 'وقت الجدولة يجب أن يكون بعد خمس دقائق على الأقل');
    scheduled = new Date(at).toISOString();
  }
  return { caption, media, targets, scheduled_at: scheduled };
}

const STATUS = { draft: 'draft', pending_approval: 'pending', scheduled: 'scheduled', publishing: 'publishing', published: 'published', partial: 'partial', failed: 'failed', cancelled: 'cancelled' };
function remote(post) {
  const results = (post.platforms || []).map((p) => ({
    platform: str(p.platform, 30), status: STATUS[p.status] || str(p.status, 30),
    url: /^https:\/\//.test(p.publishedUrl || p.platformPostUrl || '') ? (p.publishedUrl || p.platformPostUrl) : null,
    error: optStr(p.error || p.errorMessage, 300),
  }));
  return { status: STATUS[post.status] || null, results, error: results.filter((x) => x.error).map((x) => `${x.platform}: ${x.error}`).join(' · ') || null };
}

// يحفظ المنشور محلياً ثم يرسله للمحرّك: مجدولاً أو فوراً
export async function publish(env, db, input, actor, send = fetch) {
  const post = cleanPost(input, await accounts(env, db, send));
  const row = await db.prepare('INSERT INTO social_posts (caption, media, targets, scheduled_at, status, created_by) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(post.caption, JSON.stringify(post.media), JSON.stringify(post.targets), post.scheduled_at, 'sending', actor).run();
  const id = row.meta.last_row_id;
  try {
    const r = await z(env, db, 'POST', '/posts', {
      content: post.caption || undefined,
      mediaItems: post.media.map((m) => (m.type ? { url: m.url, type: m.type } : { url: m.url })),
      platforms: post.targets.map((t) => ({ platform: t.platform, accountId: t.account_id,
        ...(t.platform === 'youtube' ? { platformSpecificData: { title: String(post.caption || '').split('\n')[0].slice(0, 95) || 'Video' } } : {}) })),
      timezone: TZ, metadata: { eyax_post_id: String(id) },
      ...(post.scheduled_at ? { scheduledFor: post.scheduled_at } : { publishNow: true }),
    }, { 'Idempotency-Key': `eyax-post-${id}` }, send);
    const p = r.post || {}; const m = remote(p);
    const status = m.status || (post.scheduled_at ? 'scheduled' : 'publishing');
    await db.prepare("UPDATE social_posts SET provider_post_id = ?, status = ?, results = ?, error = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(String(p._id || p.id || ''), status, JSON.stringify(m.results), m.error, id).run();
    await log(db, actor, 'social.post', `${(post.caption || '').slice(0, 80)} · ${post.targets.map((t) => t.platform).join('، ')}`, `social:${id}`);
    return { id, status };
  } catch (e) {
    await db.prepare("UPDATE social_posts SET status = 'failed', error = ?, updated_at = datetime('now') WHERE id = ?").bind(str(e.message, 300), id).run();
    throw e;
  }
}

export async function refreshPost(env, db, id, send = fetch) {
  const p = await db.prepare('SELECT * FROM social_posts WHERE id = ?').bind(id).first();
  if (!p) fail(404, 'المنشور غير موجود');
  if (!p.provider_post_id) return p;
  const r = await z(env, db, 'GET', `/posts/${encodeURIComponent(p.provider_post_id)}`, undefined, {}, send);
  const m = remote(r.post || r);
  await db.prepare("UPDATE social_posts SET status = COALESCE(?, status), results = ?, error = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(m.status, JSON.stringify(m.results), m.error, id).run();
  return db.prepare('SELECT * FROM social_posts WHERE id = ?').bind(id).first();
}

// إلغاء منشور مجدول لم يخرج بعد
export async function cancelPost(env, db, id, send = fetch) {
  const p = await db.prepare('SELECT * FROM social_posts WHERE id = ?').bind(id).first();
  if (!p) fail(404, 'المنشور غير موجود');
  if (p.status !== 'scheduled') fail(409, 'لا يُلغى إلا منشور مجدول لم يُنشر بعد');
  if (p.provider_post_id) await z(env, db, 'DELETE', `/posts/${encodeURIComponent(p.provider_post_id)}`, undefined, {}, send);
  await db.prepare("UPDATE social_posts SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").bind(id).run();
}

export const listPosts = async (db) => (await db.prepare('SELECT * FROM social_posts ORDER BY id DESC LIMIT 60').all()).results
  .map((p) => ({ ...p, media: JSON.parse(p.media || '[]'), targets: JSON.parse(p.targets || '[]'), results: JSON.parse(p.results || '[]') }));
