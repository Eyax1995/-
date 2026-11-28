// أدوات مشتركة: الردود، التشفير، الجلسات، التحقق من المدخلات

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}
export const fail = (status, message, extra) => { throw new HttpError(status, message, extra); };

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

export async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

export function randomToken(bytes = 32) {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}

// مقارنة بزمن ثابت
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function cookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

const SESSION_DAYS = 30;

export async function openSession(db, request, label) {
  const token = randomToken();
  await db.prepare(
    "INSERT INTO sessions (token_hash, expires_at, label) VALUES (?, datetime('now', ?), ?)")
    .bind(await sha256(token), `+${SESSION_DAYS} days`, label || null).run();
  const secure = new URL(request.url).protocol === 'https:' ? ' Secure;' : '';
  return `ex_s=${token}; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

export async function sessionOwner(db, request) {
  const token = cookie(request, 'ex_s');
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const row = await db.prepare(
    "SELECT token_hash FROM sessions WHERE token_hash = ? AND expires_at > datetime('now')")
    .bind(await sha256(token)).first();
  if (!row) return null;
  return db.prepare('SELECT id, name FROM owner WHERE id = 1').first();
}

export async function readBody(request) {
  const text = await request.text();
  if (text.length > 100_000) fail(413, 'الطلب أكبر من المسموح');
  if (!text) return {};
  try {
    const v = JSON.parse(text);
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail(400, 'صيغة الطلب غير صحيحة');
    return v;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    fail(400, 'صيغة الطلب غير صحيحة');
  }
}

// ——— تحقق من الحقول ———
export const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const optStr = (v, max = 4000) => { const s = str(v, max); return s || null; };
export const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);
export const intOrNull = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
export const dateOrNull = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
export const colorOr = (v, dflt) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : dflt);
export function httpUrlOrNull(v) {
  const s = str(v, 500);
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch { return null; }
}

export async function log(db, actor, kind, text, ref) {
  await db.prepare('INSERT INTO feed (actor, kind, text, ref) VALUES (?, ?, ?, ?)')
    .bind(actor, kind, String(text).slice(0, 600), ref || null).run();
}

// اليوم بتوقيت الرياض
export function today() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}
