// التحقق بخطوتين: TOTP (RFC 6238، SHA-1، 6 أرقام، 30 ثانية) + تشفير السر في القاعدة بـ AES-GCM
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const enc = new TextEncoder();

export function base32(bytes) {
  let bits = 0; let value = 0; let out = '';
  for (const b of bytes) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += ALPHA[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits) out += ALPHA[(value << (5 - bits)) & 31];
  return out;
}

export function unbase32(text) {
  let bits = 0; let value = 0; const out = [];
  for (const ch of String(text).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    value = (value << 5) | ALPHA.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}

export const newSecret = () => base32(crypto.getRandomValues(new Uint8Array(20)));

export async function totpAt(secretBytes, step) {
  const msg = new Uint8Array(8);
  new DataView(msg.buffer).setUint32(4, step);          // الخطوات تبقى ضمن 32 بت لعقود
  const key = await crypto.subtle.importKey('raw', secretBytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const o = mac[19] & 15;
  const code = ((mac[o] & 127) << 24) | (mac[o + 1] << 16) | (mac[o + 2] << 8) | mac[o + 3];
  return String(code % 1_000_000).padStart(6, '0');
}

// يعيد رقم الخطوة المطابقة (نافذة ±1) إن كانت أحدث من آخر خطوة استُخدمت، وإلا null
export async function verifyTotp(secret, code, lastStep = 0, now = Date.now()) {
  const given = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(given)) return null;
  const bytes = unbase32(secret);
  const cur = Math.floor(now / 30000);
  let hit = null;
  for (const step of [cur - 1, cur, cur + 1]) {
    const want = await totpAt(bytes, step);
    let diff = 0;
    for (let i = 0; i < 6; i++) diff |= want.charCodeAt(i) ^ given.charCodeAt(i);
    if (diff === 0 && step > lastStep) hit = step;
  }
  return hit;
}

async function aesKey(secret) {
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(`eyax-totp:${secret}`)),
    'AES-GCM', false, ['encrypt', 'decrypt']);
}
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s) => new Uint8Array(s.match(/../g).map((x) => parseInt(x, 16)));

export async function seal(encKey, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(encKey), enc.encode(text));
  return `${hex(iv)}.${hex(ct)}`;
}

export async function unseal(encKey, sealed) {
  const [iv, ct] = String(sealed).split('.');
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unhex(iv) }, await aesKey(encKey), unhex(ct));
  return new TextDecoder().decode(pt);
}
