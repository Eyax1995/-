// اختبارات موصّلات الأنظمة (Cloudflare ومنصة نُبل) بمحاكٍ
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { cfOverview, cfDeploy, hubOverview } from '../functions/_lib/connectors.js';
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
for (const f of readdirSync(new URL('../migrations/', import.meta.url)).filter((n) => n.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
const db = d1(sqlite); const env = { ENC_KEY: 'k' };
const reply = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
const calls = [];
const fake = async (url, init = {}) => {
  url = String(url); calls.push([url, init]);
  const auth = init.headers?.authorization;
  if (url.startsWith('https://api.cloudflare.com')) {
    if (auth !== 'Bearer cf-token-value-0123456789') return reply({ success: false, errors: [{ message: 'Invalid API Token' }] }, 401);
    if (url.includes('/accounts?')) return reply({ success: true, result: [{ id: 'acc1', name: 'حسابي' }] });
    if (url.includes('/zones?')) return reply({ success: true, result: [{ name: 'eyax.win', status: 'active' }] });
    if (url.endsWith('/workers/scripts')) return reply({ success: false, errors: [{ message: 'no permission' }] }, 403);
    if (url.includes('/pages/projects?')) return reply({ success: true, result: [{ name: 'eyax-os', domains: ['eyax-os.pages.dev', 'eyax.win'], production_branch: 'main', source: { type: 'github' }, latest_deployment: { created_on: '2026-11-28T16:00:00Z', latest_stage: { name: 'deploy', status: 'success' }, deployment_trigger: { metadata: { commit_message: 'x' } } } }, { name: 'manual', domains: [], production_branch: 'main', source: null }] });
    if (url.endsWith('/pages/projects/eyax-os')) return reply({ success: true, result: { name: 'eyax-os', production_branch: 'main', source: { type: 'github' } } });
    if (url.endsWith('/pages/projects/manual')) return reply({ success: true, result: { name: 'manual', production_branch: 'main', source: null } });
    if (url.endsWith('/deployments') && init.method === 'POST') return reply({ success: true, result: { id: 'dep1', url: 'https://x.pages.dev' } });
  }
  if (url.startsWith('https://nubl-ebtikar.online')) {
    if (auth !== `Bearer nhk_${'a'.repeat(40)}`) return reply({ error: 'غير مصرح' }, 401);
    return reply({ today: '2026-11-28', tasks_open: 7, tasks: [{ id: 5, number: 'T-2026-0005', title: 'تصميم', status: 'جارية', due_date: '2026-11-27', client: 'عميل', pass_hash: 'leak' }], followups: [{ id: 1, name: 'أحمد', next_followup: '2026-11-28' }], content: [] });
  }
  return reply({}, 404);
};
const realFetch = globalThis.fetch; globalThis.fetch = fake;
const put = async (name, value) => sqlite.prepare('INSERT OR REPLACE INTO vault (name, sealed) VALUES (?, ?)').run(name, await seal('k', value));

console.log('Cloudflare');
check('بلا رمز: رسالة واضحة', await cfOverview(env, db).then(() => false, (e) => e.status === 400));
await put('cloudflare_token', 'wrong-token-000000000000');
check('رمز خاطئ: خطأ Cloudflare يظهر', await cfOverview(env, db).then(() => false, (e) => e.status === 502 && e.message.includes('Invalid API Token')));
await put('cloudflare_token', 'cf-token-value-0123456789');
const o = await cfOverview(env, db);
check('النظرة العامة تجمع النطاقات والمواقع', o.account === 'حسابي' && o.zones[0].name === 'eyax.win' && o.pages[0].domains[0] === 'eyax.win' && o.pages[0].last.status === 'success');
check('قسم بلا صلاحية يعود بخطئه ولا يُسقط الباقي', typeof o.workers.error === 'string');
check('اسم مشروع غير صحيح مرفوض قبل الاتصال', await cfDeploy(env, db, '../x').then(() => false, (e) => e.status === 400));
check('مشروع بلا مستودع لا يُعاد نشره', await cfDeploy(env, db, 'manual').then(() => false, (e) => e.status === 400));
calls.length = 0;
const dep = await cfDeploy(env, db, 'eyax-os');
check('إعادة النشر من فرع الإنتاج', dep.id === 'dep1' && calls.at(-1)[1].body.get('branch') === 'main');

check('انقطاع الشبكة يعود برسالة واضحة', await cfOverview(env, db, async () => { throw new TypeError('fetch failed'); }).then(() => false, (e) => e.status === 502 && e.message.includes('تعذّر الاتصال')));

console.log('منصة نُبل');
await put('nubl_hub_key', `nhk_${'a'.repeat(40)}`);
const h = await hubOverview(env, db);
check('موجز اليوم يُقرأ بحقول محددة فقط', h.tasks_open === 7 && h.tasks[0].title === 'تصميم' && h.tasks[0].due === '2026-11-27' && !('pass_hash' in h.tasks[0]) && h.tasks[0].link.endsWith('#/tasks/5'));

console.log('الوكلاء');
sqlite.exec("INSERT INTO spaces (name_ar, name_en) VALUES ('أ', 'A'); INSERT INTO agents (name, kind) VALUES ('عام', 'ai'); INSERT INTO agents (name, kind, space_id) VALUES ('محصور', 'ai', 1);");
const seen = [];
const model = () => { let turn = 0; return async (p) => { seen.push(structuredClone(p)); turn++;
  if (turn === 1) return { stop_reason: 'tool_use', usage: {}, content: [{ type: 'tool_use', id: 'a', name: 'list_nubl_hub', input: {} }, { type: 'tool_use', id: 'b', name: 'list_cloudflare', input: {} }] };
  return { stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: 'تم' }] }; }; };
const res = () => seen.at(-1).messages.at(-1).content.map((c) => JSON.parse(c.content));
await runAgent(env, db, sqlite.prepare('SELECT * FROM agents WHERE id = 1').get(), 'manual', model());
check('وكيل بلا نطاق يقرأ الأنظمة', res()[0].tasks_open === 7 && res()[1].account === 'حسابي');
await runAgent(env, db, sqlite.prepare('SELECT * FROM agents WHERE id = 2').get(), 'manual', model());
check('ووكيل محصور بمساحة لا يقرؤها', Boolean(res()[0].error) && Boolean(res()[1].error));
check('لا مفتاح يتسرب إلى النموذج', !JSON.stringify(seen).includes('cf-token-value') && !JSON.stringify(seen).includes('nhk_'));
globalThis.fetch = realFetch;

if (process.env.BASE) {
  console.log('واجهة الخادم');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  check('الأنظمة بلا جلسة مرفوضة', (await call('GET', '/api/systems/cloudflare')).status === 401);
  await call('POST', '/api/login', { password: 'long-password-1' });
  check('بلا مفتاح = 400', (await call('GET', '/api/systems/cloudflare')).status === 400 && (await call('GET', '/api/systems/hub')).status === 400);
  check('الخزنة تقبل مفاتيح الأنظمة', (await call('POST', '/api/vault', { name: 'cloudflare_token', value: 'x'.repeat(40) })).status === 200);
  check('نشر باسم غير صحيح = 400', (await call('POST', '/api/systems/cloudflare/deploy', { project: 'Bad Name' })).status === 400);
  await call('DELETE', '/api/vault/cloudflare_token');
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
