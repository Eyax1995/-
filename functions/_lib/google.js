// ربط Google متعدد الحسابات: OAuth، التقويم، البريد.
// رمز التحديث ورمز الوصول يُحفظان مشفّرين بـ ENC_KEY، ولا يعودان إلى الواجهة.
import { fail, hmacHex, randomToken, safeEqual, sha256, str, optStr, intOrNull, cookie } from './core.js';
import { seal, unseal } from './totp.js';

export const SCOPES = [
  'openid', 'email',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/drive',
];
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TZ = 'Asia/Riyadh';

async function vaultGet(env, db, name) {
  const row = await db.prepare('SELECT sealed FROM vault WHERE name = ?').bind(name).first();
  return row ? unseal(env.ENC_KEY, row.sealed) : null;
}

export async function clientConfig(env, db, request) {
  if (!env.ENC_KEY) fail(503, 'مفتاح التشفير غير مضبوط في الخادم');
  const id = await vaultGet(env, db, 'google_client_id');
  const secret = await vaultGet(env, db, 'google_client_secret');
  if (!id || !secret) fail(400, 'أضف معرّف عميل Google وسرّه أولاً');
  return { id, secret, redirect: `${new URL(request.url).origin}/api/google/callback` };
}

// الحالة موقّعة ومربوطة بجلسة المالك: لا تُقبل من جلسة أخرى ولا بعد عشر دقائق
export async function makeState(env, request, meta) {
  const body = `${Date.now()}.${randomToken(8)}.${encodeURIComponent(JSON.stringify(meta))}`;
  const sig = await hmacHex(env.ENC_KEY, `${body}|${await sha256(cookie(request, 'ex_s') || '')}`);
  return `${body}.${sig}`;
}

export async function readState(env, request, state) {
  const parts = String(state || '').split('.');
  if (parts.length !== 4) return null;
  const [ts, nonce, meta, sig] = parts;
  const want = await hmacHex(env.ENC_KEY, `${ts}.${nonce}.${meta}|${await sha256(cookie(request, 'ex_s') || '')}`);
  if (!safeEqual(sig, want) || Date.now() - Number(ts) > 600000) return null;
  try { return JSON.parse(decodeURIComponent(meta)); } catch { return null; }
}

export function authUrl(cfg, state, hint) {
  const q = new URLSearchParams({
    client_id: cfg.id, redirect_uri: cfg.redirect, response_type: 'code', scope: SCOPES.join(' '),
    access_type: 'offline', prompt: 'consent select_account', include_granted_scopes: 'true', state,
  });
  if (hint) q.set('login_hint', hint);
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

async function reach(send, url, init) {
  try { return await send(url, { ...init, signal: AbortSignal.timeout(15000) }); }
  catch { fail(502, 'تعذّر الاتصال بـ Google'); }
}

async function tokenCall(params, send = fetch) {
  const res = await reach(send, TOKEN_URL, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export async function connect(env, db, cfg, code, meta, send = fetch) {
  const { ok, data } = await tokenCall({
    code, client_id: cfg.id, client_secret: cfg.secret, redirect_uri: cfg.redirect, grant_type: 'authorization_code' }, send);
  if (!ok || !data.access_token) fail(400, 'رفض Google إتمام الربط');
  if (!data.refresh_token) fail(400, 'لم يُرسل Google رمز تحديث. أزل صلاحية التطبيق من حسابك ثم أعد الربط');
  const who = await send('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { authorization: `Bearer ${data.access_token}` } }).then((r) => r.json()).catch(() => ({}));
  const email = str(who.email, 200).toLowerCase();
  if (!email) fail(400, 'تعذّر معرفة بريد الحساب');
  const spaceId = intOrNull(meta?.space_id);
  await db.prepare(
    `INSERT INTO google_accounts (email, label, space_id, refresh_sealed, access_sealed, access_exp, scopes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'ok')
     ON CONFLICT(email) DO UPDATE SET label = excluded.label, space_id = excluded.space_id,
       refresh_sealed = excluded.refresh_sealed, access_sealed = excluded.access_sealed,
       access_exp = excluded.access_exp, scopes = excluded.scopes, status = 'ok'`)
    .bind(email, optStr(meta?.label, 60), spaceId, await seal(env.ENC_KEY, data.refresh_token),
      await seal(env.ENC_KEY, data.access_token), Date.now() + (Number(data.expires_in) || 3000) * 1000 - 60000,
      str(data.scope, 1000)).run();
  return email;
}

async function accessToken(env, db, acc, send) {
  if (acc.access_sealed && acc.access_exp > Date.now()) return unseal(env.ENC_KEY, acc.access_sealed);
  const cid = await vaultGet(env, db, 'google_client_id');
  const secret = await vaultGet(env, db, 'google_client_secret');
  const { ok, data } = await tokenCall({
    client_id: cid, client_secret: secret, grant_type: 'refresh_token',
    refresh_token: await unseal(env.ENC_KEY, acc.refresh_sealed) }, send);
  if (!ok || !data.access_token) {
    // invalid_grant: سُحبت الصلاحية أو انتهى الرمز. يُعلَّم الحساب ليعيد المالك ربطه
    if (data.error === 'invalid_grant') await db.prepare("UPDATE google_accounts SET status = 'reconnect' WHERE id = ?").bind(acc.id).run();
    fail(502, `انقطع ربط ${acc.email}. أعد ربطه من «المزيد»`);
  }
  const exp = Date.now() + (Number(data.expires_in) || 3000) * 1000 - 60000;
  await db.prepare('UPDATE google_accounts SET access_sealed = ?, access_exp = ? WHERE id = ?')
    .bind(await seal(env.ENC_KEY, data.access_token), exp, acc.id).run();
  return data.access_token;
}

export async function gapi(env, db, acc, url, init = {}, send = fetch) {
  const token = await accessToken(env, db, acc, send);
  const res = await reach(send, url, {
    ...init, headers: { authorization: `Bearer ${token}`, ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) fail(502, `Google: ${str(data.error?.message, 200) || res.status}`);
  return data;
}

export const accountsFor = async (db, spaceId) => (await (spaceId
  ? db.prepare("SELECT * FROM google_accounts WHERE status = 'ok' AND space_id = ? ORDER BY id").bind(spaceId)
  : db.prepare("SELECT * FROM google_accounts WHERE status = 'ok' ORDER BY id")).all()).results;

export const accountById = async (db, id) => (await db.prepare('SELECT * FROM google_accounts WHERE id = ?').bind(intOrNull(id)).first())
  || fail(404, 'حساب Google غير موجود');

// ——— التقويم ———
const riyadhDay = (offset = 0) => new Date(Date.now() + 3 * 3600e3 + offset * 864e5).toISOString().slice(0, 10);

export async function listEvents(env, db, acc, days = 2, send = fetch) {
  const q = new URLSearchParams({
    timeMin: `${riyadhDay(0)}T00:00:00+03:00`, timeMax: `${riyadhDay(Math.min(Math.max(days, 1), 14))}T00:00:00+03:00`,
    singleEvents: 'true', orderBy: 'startTime', maxResults: '40', timeZone: TZ,
  });
  const data = await gapi(env, db, acc, `https://www.googleapis.com/calendar/v3/calendars/primary/events?${q}`, {}, send);
  return (data.items || []).filter((e) => e.status !== 'cancelled').map((e) => ({
    id: e.id, account_id: acc.id, account: acc.label || acc.email, summary: str(e.summary, 200) || '(بلا عنوان)',
    start: e.start?.dateTime || e.start?.date, end: e.end?.dateTime || e.end?.date, all_day: Boolean(e.start?.date),
    location: optStr(e.location, 200), link: e.htmlLink || null, meet: e.hangoutLink || null,
  }));
}

const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
export function cleanEvent(input) {
  const summary = str(input.summary, 200);
  if (!summary) fail(400, 'عنوان الموعد مطلوب');
  if (!LOCAL.test(input.start || '') || !LOCAL.test(input.end || '')) fail(400, 'وقت البداية والنهاية مطلوبان بصيغة YYYY-MM-DDTHH:MM');
  if (input.end <= input.start) fail(400, 'نهاية الموعد يجب أن تكون بعد بدايته');
  return { summary, start: input.start, end: input.end, description: optStr(input.description, 2000), location: optStr(input.location, 200) };
}

export async function createEvent(env, db, acc, input, send = fetch) {
  const ev = cleanEvent(input);
  const data = await gapi(env, db, acc, 'https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    body: JSON.stringify({
      summary: ev.summary, description: ev.description || undefined, location: ev.location || undefined,
      start: { dateTime: `${ev.start}:00`, timeZone: TZ }, end: { dateTime: `${ev.end}:00`, timeZone: TZ },
    }),
  }, send);
  return { event_id: data.id, link: data.htmlLink || null };
}

// ——— البريد ———
const header = (msg, name) => msg.payload?.headers?.find((h) => h.name.toLowerCase() === name)?.value || '';

export async function listInbox(env, db, acc, max = 8, send = fetch) {
  const q = new URLSearchParams({ q: 'in:inbox is:unread -category:promotions -category:social', maxResults: String(Math.min(max, 15)) });
  const list = await gapi(env, db, acc, `https://gmail.googleapis.com/gmail/v1/users/me/messages?${q}`, {}, send);
  const out = [];
  for (const m of list.messages || []) {
    const msg = await gapi(env, db, acc,
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`, {}, send);
    out.push({
      id: msg.id, thread_id: msg.threadId, account_id: acc.id, account: acc.label || acc.email,
      from: str(header(msg, 'from'), 200), subject: str(header(msg, 'subject'), 300) || '(بلا عنوان)',
      snippet: str(msg.snippet, 300), at: Number(msg.internalDate) || 0,
      link: `https://mail.google.com/mail/u/${encodeURIComponent(acc.email)}/#inbox/${msg.threadId}`,
    });
  }
  return out;
}

const EMAIL = /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']+$/;
export function cleanEmail(input) {
  const to = str(input.to, 200);
  const subject = str(input.subject, 300).replace(/[\r\n]+/g, ' ');
  const body = str(input.body, 20000);
  if (!EMAIL.test(to)) fail(400, 'عنوان المستلم غير صحيح');
  if (!subject || !body) fail(400, 'الموضوع والنص مطلوبان');
  return { to, subject, body };
}

const b64url = (text) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const mimeWord = (text) => `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(text)))}?=`;

export function rawEmail({ to, subject, body }) {
  return b64url([`To: ${to}`, `Subject: ${mimeWord(subject)}`, 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit', '', body].join('\r\n'));
}

export async function sendEmail(env, db, acc, input, send = fetch) {
  const data = await gapi(env, db, acc, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST', body: JSON.stringify({ raw: rawEmail(cleanEmail(input)) }) }, send);
  return { message_id: data.id };
}

export async function revoke(env, acc, send = fetch) {
  try {
    await send(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(await unseal(env.ENC_KEY, acc.refresh_sealed))}`,
      { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  } catch { /* الحذف المحلي يتم على أي حال */ }
}
