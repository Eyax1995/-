// اختبارات منصات التواصل (محرّك Zernio) بمحاكٍ: الربط، النشر والجدولة، والوكلاء بموافقة المالك فقط
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import * as social from '../functions/_lib/social.js';
import { applyAny, ALWAYS_APPROVE } from '../functions/_lib/actions.js';
import { runAgent } from '../functions/_lib/agents.js';
import { seal } from '../functions/_lib/totp.js';

let passed = 0; let failed = 0;
const check = (name, cond, detail = '') => { if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name} ${detail}`); } };
function d1(sqlite) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async first() { return sqlite.prepare(sql).get(...args) ?? null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const r = sqlite.prepare(sql).run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } }; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
}
const sqlite = new DatabaseSync(':memory:');
const dir = new URL('../migrations/', import.meta.url);
for (const f of readdirSync(dir).sort()) sqlite.exec(readFileSync(new URL(f, dir), 'utf8'));
const db = d1(sqlite); const env = { ENC_KEY: 'k' };
const reply = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
const KEY = 'zk_live_0123456789abcdef';
const calls = []; let failPosts = false;
const remoteAccounts = [
  { _id: 'ig1', platform: 'instagram', username: 'eyad', displayName: 'Eyad', profileUrl: 'https://instagram.com/eyad', isActive: true },
  { _id: 'x1', platform: 'twitter', username: 'eyadx', isActive: true },
  { _id: 'li1', platform: 'linkedin', username: 'eyad-li', isActive: true, needsReconnection: true },
  { _id: 'yt1', platform: 'youtube', username: 'eyadtube', isActive: true },
];
const fake = async (url, init = {}) => {
  url = String(url); calls.push([url, init]);
  if (!url.startsWith('https://zernio.com/api/v1')) return reply({}, 404);
  if (init.headers?.authorization !== `Bearer ${KEY}`) return reply({ error: 'Invalid API key' }, 401);
  const path = url.slice('https://zernio.com/api/v1'.length); const m = init.method || 'GET';
  if (m === 'POST' && path === '/profiles') return reply({ profile: { _id: 'prof1' } }, 201);
  if (m === 'GET' && path.startsWith('/accounts?')) return reply({ accounts: remoteAccounts });
  if (m === 'GET' && path.startsWith('/connect/')) return reply({ authUrl: `https://zernio.com/oauth/${path.split('/')[2].split('?')[0]}` });
  if (m === 'DELETE' && path.startsWith('/accounts/')) return reply({ ok: true });
  if (m === 'POST' && path === '/posts') {
    if (failPosts) return reply({ error: 'Media too large' }, 422);
    const b = JSON.parse(init.body);
    return reply({ post: { _id: 'rp1', status: b.publishNow ? 'publishing' : 'scheduled', platforms: b.platforms.map((p) => ({ platform: p.platform, status: 'pending' })) } }, 201);
  }
  if (m === 'GET' && path === '/posts/rp1') return reply({ post: { _id: 'rp1', status: 'partial', platforms: [{ platform: 'twitter', status: 'published', publishedUrl: 'https://x.com/eyadx/1' }, { platform: 'instagram', status: 'failed', error: 'aspect ratio' }] } });
  if (m === 'DELETE' && path === '/posts/rp1') return reply({ ok: true });
  return reply({ error: 'not found' }, 404);
};
const realFetch = globalThis.fetch; globalThis.fetch = fake;
const put = async (name, value) => sqlite.prepare('INSERT OR REPLACE INTO vault (name, sealed) VALUES (?, ?)').run(name, await seal('k', value));
const rejects = (p, status, text) => p.then(() => false, (e) => e.status === status && (!text || e.message.includes(text)));
const later = (min) => new Date(Date.now() + 3 * 3600000 + min * 60000).toISOString().slice(0, 16);

console.log('الربط');
check('بلا مفتاح: رسالة واضحة', await rejects(social.connectUrl(env, db, 'instagram', 'https://eyax.win/app/'), 400, 'Zernio'));
check('بلا ملف حسابات: قائمة فارغة بلا اتصال', (await social.accounts(env, db)).length === 0 && calls.length === 0);
await put('zernio_key', 'wrong-key');
check('مفتاح خاطئ: خطأ المحرّك يظهر', await rejects(social.connectUrl(env, db, 'instagram', 'https://eyax.win/app/'), 502, 'Invalid API key'));
await put('zernio_key', KEY);
check('منصة غير مدعومة مرفوضة', await rejects(social.connectUrl(env, db, 'myspace', 'https://eyax.win/app/'), 400));
calls.length = 0;
const link = await social.connectUrl(env, db, 'instagram', 'https://eyax.win/app/#social');
check('رابط الربط الرسمي يعود', link === 'https://zernio.com/oauth/instagram' && calls.at(-1)[0].includes('profileId=prof1') && calls.at(-1)[0].includes('redirect_url='));
await social.connectUrl(env, db, 'twitter', 'https://eyax.win/app/');
check('ملف الحسابات يُنشأ مرة واحدة', calls.filter(([u, i]) => u.endsWith('/profiles') && i.method === 'POST').length === 1);
const mine = await social.accounts(env, db);
check('الحسابات تُقرأ بحقول محددة', mine.length === 4 && mine[0].id === 'ig1' && mine[0].url === 'https://instagram.com/eyad' && mine[2].reconnect === true);
check('فصل حساب ليس لي مرفوض', await rejects(social.disconnect(env, db, 'other9'), 404));
calls.length = 0; await social.disconnect(env, db, 'x1');
check('فصل حسابي يصل المحرّك', calls.at(-1)[1].method === 'DELETE' && calls.at(-1)[0].endsWith('/accounts/x1'));

console.log('التحقق من المنشور');
const bad = (input, text) => { try { social.cleanPost(input, mine); return false; } catch (e) { return e.status === 400 && (!text || e.message.includes(text)); } };
check('بلا حسابات مرفوض', bad({ caption: 'x', account_ids: [] }));
check('حساب ليس لي مرفوض', bad({ caption: 'x', account_ids: ['x1', 'stranger'] }, 'غير مربوط'));
check('حساب يحتاج إعادة ربط مرفوض', bad({ caption: 'x', account_ids: ['li1'] }));
check('منشور فارغ مرفوض', bad({ account_ids: ['x1'] }, 'فارغ'));
check('إنستغرام بلا وسائط مرفوض', bad({ caption: 'x', account_ids: ['ig1'] }, 'instagram'));
check('يوتيوب بلا فيديو مرفوض', bad({ caption: 'x', account_ids: ['yt1'], media: [{ url: 'https://cdn.example.com/a.jpg', type: 'image' }] }, 'يوتيوب'));
check('رابط وسائط غير https يُسقط', bad({ account_ids: ['ig1'], media: [{ url: 'http://cdn.example.com/a.jpg' }, { url: 'javascript:alert(1)' }] }));
check('وقت بصيغة خاطئة مرفوض', bad({ caption: 'x', account_ids: ['x1'], scheduled_at: 'غداً' }));
check('وقت في الماضي مرفوض', bad({ caption: 'x', account_ids: ['x1'], scheduled_at: '2020-01-01T10:00' }, 'خمس دقائق'));
const ok = social.cleanPost({ caption: ' مرحبا ', account_ids: ['x1', 'x1'], scheduled_at: later(60) }, mine);
check('الوقت يُحوَّل من توقيت الرياض', ok.targets.length === 1 && Math.abs(Date.parse(ok.scheduled_at) - (Date.now() + 3600000)) < 120000);

console.log('النشر والجدولة');
calls.length = 0;
const now = await social.publish(env, db, { caption: 'منشور الآن', account_ids: ['x1'] }, 'owner');
const sent = JSON.parse(calls.at(-1)[1].body);
check('نشر فوري', now.status === 'publishing' && sent.publishNow === true && sent.platforms[0].accountId === 'x1' && !('scheduledFor' in sent));
check('مفتاح منع التكرار مع كل منشور', calls.at(-1)[1].headers['Idempotency-Key'] === `eyax-post-${now.id}`);
const sch = await social.publish(env, db, { caption: 'مجدول', account_ids: ['x1', 'ig1'], media: [{ url: 'https://cdn.example.com/a.jpg', type: 'image' }], scheduled_at: later(90) }, 'owner');
const sent2 = JSON.parse(calls.at(-1)[1].body);
check('جدولة', sch.status === 'scheduled' && typeof sent2.scheduledFor === 'string' && !sent2.publishNow && sent2.mediaItems[0].url.startsWith('https://cdn.'));
check('السجل يذكر المنشور', sqlite.prepare("SELECT COUNT(*) AS n FROM feed WHERE kind = 'social.post'").get().n === 2);
failPosts = true;
check('رفض المحرّك يظهر', await rejects(social.publish(env, db, { caption: 'يفشل', account_ids: ['x1'] }, 'owner'), 502, 'Media too large'));
failPosts = false;
const failedRow = sqlite.prepare("SELECT * FROM social_posts WHERE caption = 'يفشل'").get();
check('والمنشور يُعلَّم فاشلاً بسببه', failedRow.status === 'failed' && failedRow.error.includes('Media too large'));
check('انقطاع الشبكة = 502 واضح', await rejects(social.publish(env, db, { caption: 'شبكة', account_ids: ['x1'] }, 'owner', async (u, i) => (String(u).includes('/posts') ? Promise.reject(new TypeError('fetch failed')) : fake(u, i))), 502, 'تعذّر الاتصال'));
const fresh = await social.refreshPost(env, db, sch.id);
const results = JSON.parse(fresh.results);
check('تحديث الحالة من المحرّك', fresh.status === 'partial' && results[0].url === 'https://x.com/eyadx/1' && fresh.error.includes('aspect ratio'));
check('لا يُلغى منشور غير مجدول', await rejects(social.cancelPost(env, db, sch.id), 409));
sqlite.prepare("UPDATE social_posts SET status = 'scheduled' WHERE id = ?").run(sch.id);
calls.length = 0; await social.cancelPost(env, db, sch.id);
check('إلغاء المجدول', calls.at(-1)[1].method === 'DELETE' && sqlite.prepare('SELECT status FROM social_posts WHERE id = ?').get(sch.id).status === 'cancelled');
check('منشور غير موجود = 404', await rejects(social.refreshPost(env, db, 999), 404));
const list = await social.listPosts(db);
check('القائمة الأحدث أولاً وبحقول مفكوكة', list[0].id > list.at(-1).id && Array.isArray(list[0].targets) && Array.isArray(list[0].media));

console.log('الوكلاء');
sqlite.exec("INSERT INTO spaces (name_ar, name_en) VALUES ('أ', 'A'); INSERT INTO agents (name, kind, autonomy) VALUES ('ينفّذ', 'ai', 'act'); INSERT INTO agents (name, kind, space_id) VALUES ('محصور', 'ai', 1);");
const seen = [];
const model = (input) => { let turn = 0; return async (p) => { seen.push(structuredClone(p)); turn++;
  if (turn === 1) return { stop_reason: 'tool_use', usage: {}, content: [{ type: 'tool_use', id: 'a', name: 'list_social_accounts', input: {} }, { type: 'tool_use', id: 'b', name: 'propose_social_post', input }] };
  return { stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: 'تم' }] }; }; };
const res = () => seen.at(-1).messages.at(-1).content.map((c) => JSON.parse(c.content));
const before = sqlite.prepare('SELECT COUNT(*) AS n FROM social_posts').get().n;
calls.length = 0;
await runAgent(env, db, sqlite.prepare('SELECT * FROM agents WHERE id = 1').get(), 'manual', model({ account_ids: ['x1'], caption: 'اقتراح وكيل', reason: 'تجربة' }));
check('الوكيل يقرأ الحسابات', Array.isArray(res()[0]) && res()[0].length === 4);
check('منشور الوكيل ينتظر الموافقة حتى لو صلاحيته «ينفّذ»', res()[1].queued_for_approval === true && ALWAYS_APPROVE.includes('social_post'));
check('ولم يخرج شيء للمحرّك', !calls.some(([u, i]) => u.endsWith('/posts') && i.method === 'POST') && sqlite.prepare('SELECT COUNT(*) AS n FROM social_posts').get().n === before);
await runAgent(env, db, sqlite.prepare('SELECT * FROM agents WHERE id = 1').get(), 'manual', model({ account_ids: ['x1'], caption: 'اقتراح وكيل', reason: 'تكرار' }));
check('المقترح المكرر لا يتكرر', res()[1].skipped === 'already proposed');
await runAgent(env, db, sqlite.prepare('SELECT * FROM agents WHERE id = 1').get(), 'manual', model({ account_ids: ['stranger'], caption: 'x' }));
check('وكيل يستهدف حساباً ليس للمالك: خطأ لا مقترح', Boolean(res()[1].error) && sqlite.prepare("SELECT COUNT(*) AS n FROM proposals WHERE kind = 'social_post'").get().n === 1);
await runAgent(env, db, sqlite.prepare('SELECT * FROM agents WHERE id = 2').get(), 'manual', model({ account_ids: ['x1'], caption: 'محصور' }));
check('وكيل محصور بمساحة لا يصل الحسابات', Boolean(res()[0].error) && Boolean(res()[1].error));
check('لا مفتاح يتسرب إلى النموذج', !JSON.stringify(seen).includes(KEY));
const prop = sqlite.prepare("SELECT * FROM proposals WHERE kind = 'social_post'").get();
calls.length = 0;
const applied = await applyAny(env, db, prop.kind, JSON.parse(prop.payload), 'owner', `agent:${prop.agent_id}`);
const row = sqlite.prepare('SELECT * FROM social_posts WHERE id = ?').get(applied.id);
check('موافقة المالك تنشر المقترح', applied.status === 'publishing' && row.caption === 'اقتراح وكيل' && row.created_by === 'agent:1' && calls.some(([u, i]) => u.endsWith('/posts') && i.method === 'POST'));
globalThis.fetch = realFetch;

if (process.env.BASE) {
  console.log('واجهة الخادم');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  check('منصات التواصل بلا جلسة مرفوضة', (await call('GET', '/api/social/overview')).status === 401 && (await call('POST', '/api/social/posts', { caption: 'x' })).status === 401);
  await call('POST', '/api/login', { password: 'long-password-1' });
  const o = await call('GET', '/api/social/overview');
  check('النظرة العامة بلا مفتاح: فارغة لا خطأ', o.status === 200 && o.data.accounts.length === 0 && Array.isArray(o.data.posts) && o.data.platforms.includes('instagram'));
  check('الربط بلا مفتاح = 400', (await call('GET', '/api/social/connect?platform=instagram')).status === 400);
  check('النشر بلا حسابات = 400', (await call('POST', '/api/social/posts', { caption: 'x', account_ids: ['a'] })).status === 400);
  check('الخزنة تقبل مفتاح المحرّك', (await call('POST', '/api/vault', { name: 'zernio_key', value: 'x'.repeat(40) })).status === 200);
  await call('DELETE', '/api/vault/zernio_key');
  check('إلغاء منشور غير موجود = 404', (await call('POST', '/api/social/posts/999/cancel')).status === 404);
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
