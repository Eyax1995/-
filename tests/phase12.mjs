// اختبارات «حياتي»: السجلات (صحة، عائلة، تقويم، جهات اتصال، متابعون) ومراقبة المواقع
//   node --no-warnings tests/phase12.mjs   (و BASE=http://localhost:8788 لاختبارات الخادم)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import * as life from '../functions/_lib/life.js';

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
const db = d1(sqlite);
const throws = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };

console.log('السجلات');
const h1 = await life.saveRecord(db, 'health', { date: '2026-12-30', data: { sleep: 7.456, steps: 8650, workout: 45, bed: '23:30', evil: 'x', notes: 'جيد' } });
let rows = await life.listRecords(db, 'health');
check('سجل صحي يُحفظ بحقوله المعروفة فقط', rows[0].data.sleep === 7.46 && rows[0].data.steps === 8650 && !('evil' in rows[0].data) && rows[0].title === '2026-12-30');
const h2 = await life.saveRecord(db, 'health', { date: '2026-12-30', data: { energy: 80 } });
rows = await life.listRecords(db, 'health');
check('سجل واحد لليوم: الثاني يحدّث الأول ولا يمسح حقوله', h1 === h2 && rows.length === 1 && rows[0].data.energy === 80 && rows[0].data.sleep === 7.46);
await life.saveRecord(db, 'health', { data: { sleep: '' } }, h1);
check('القيمة الفارغة تحذف الحقل', !('sleep' in (await life.listRecords(db, 'health'))[0].data));
check('الصحة بلا تاريخ تُرفض', (await throws(() => life.saveRecord(db, 'health', { data: { sleep: 7 } })))?.status === 400);
check('رقم خارج الحد يُرفض', (await throws(() => life.saveRecord(db, 'health', { date: '2026-12-29', data: { sleep: 40 } })))?.status === 400);
check('وقت غير صحيح يُرفض', (await throws(() => life.saveRecord(db, 'health', { date: '2026-12-29', data: { bed: '25:99' } })))?.status === 400);
check('نوع غير معروف يُرفض', (await throws(() => life.listRecords(db, 'secrets')))?.status === 404);
const f1 = await life.saveRecord(db, 'family', { title: 'خطة نهاية الأسبوع', date: '2027-01-03', data: { member: 'شذى' } });
await life.saveRecord(db, 'family', { status: 'done' }, f1);
check('مهمة عائلية تُنجز وتحتفظ ببياناتها', (await life.listRecords(db, 'family'))[0].status === 'done' && (await life.listRecords(db, 'family'))[0].data.member === 'شذى');
check('حالة غير معروفة تُتجاهل', (await life.saveRecord(db, 'family', { status: 'hacked' }, f1)) && (await life.listRecords(db, 'family'))[0].status === 'done');
check('عنوان فارغ يُرفض', (await throws(() => life.saveRecord(db, 'event', { title: ' ' })))?.status === 400);
await life.saveRecord(db, 'content', { title: 'ريلز', date: '2027-01-06', status: 'draft', data: { platform: 'Instagram' } });
check('محتوى بحالته', (await life.listRecords(db, 'content'))[0].status === 'draft');
await life.saveRecord(db, 'followers', { date: '2026-12-30', data: { platform: 'Instagram', handle: '@eyax.249', count: 13138 } });
await life.saveRecord(db, 'followers', { date: '2026-12-31', data: { platform: 'Instagram', handle: '@eyax.249', count: 13200 } });
rows = await life.listRecords(db, 'followers');
check('المتابعون: لقطة لكل تاريخ بعنوان الحساب', rows.length === 2 && rows[0].title === 'Instagram @eyax.249' && rows[0].data.count === 13200);
check('المتابعون بلا عدد يُرفض', (await throws(() => life.saveRecord(db, 'followers', { date: '2026-12-31', data: { platform: 'X', handle: '@a' } })))?.status === 400);
check('تعديل بنوع خاطئ لا يصل لسجل نوع آخر', (await throws(() => life.saveRecord(db, 'contact', { title: 'x' }, f1)))?.status === 404);
await life.deleteRecord(db, 'family', f1);
check('الحذف', (await life.listRecords(db, 'family')).length === 0 && (await throws(() => life.deleteRecord(db, 'family', f1)))?.status === 404);

console.log('مراقبة المواقع');
await life.addSite(db, { url: 'https://eyax.win', name: 'EYAX' });
await life.addSite(db, { url: 'https://down.example.com' });
check('رابط غير https يُرفض', (await throws(() => life.addSite(db, { url: 'http://eyax.win' })))?.status === 400);
check('عنوان داخلي يُرفض', (await throws(() => life.addSite(db, { url: 'https://localhost/x' })))?.status === 400 && (await throws(() => life.addSite(db, { url: 'https://10.0.0.1/' })))?.status === 400);
check('التكرار يُرفض', (await throws(() => life.addSite(db, { url: 'https://eyax.win' })))?.status === 409);
const sites = await life.checkSites(db, async (url) => { if (String(url).includes('down')) throw new Error('x'); return { status: 200 }; });
check('الفحص يسجّل الحالة لكل موقع', sites[0].ok === 1 && sites[0].last_status === 200 && sites[1].ok === 0 && sites[1].last_status === 0 && Boolean(sites[1].last_at));
check('الاسم الافتراضي من النطاق', sites[1].name === 'down.example.com');
await life.removeSite(db, sites[1].id);
check('حذف موقع', (await life.listSites(db)).length === 1);

if (process.env.BASE) {
  console.log('واجهة الخادم');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set && !headers.authorization) jar = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  check('بلا دخول: مرفوض', (await call('GET', '/api/life/health')).status === 401);
  await call('POST', '/api/login', { password: process.env.PASS || 'long-password-1' });
  const a = await call('POST', '/api/life/contact', { title: 'جهة اختبار', data: { phone: '0500000000' } });
  check('إضافة جهة اتصال', a.status === 200 && a.data.id > 0);
  check('تعديلها', (await call('PUT', `/api/life/contact/${a.data.id}`, { data: { relation: 'عمل' } })).status === 200);
  const l = await call('GET', '/api/life/contact');
  check('القراءة تعيد البيانات مدموجة', l.data.records.find((r) => r.id === a.data.id)?.data.relation === 'عمل' && l.data.records.find((r) => r.id === a.data.id)?.data.phone === '0500000000');
  check('حذفها', (await call('DELETE', `/api/life/contact/${a.data.id}`)).status === 200);
  check('نوع غير معروف 404', (await call('GET', '/api/life/vault')).status === 404);
  const tk = await call('POST', '/api/tokens', { name: 'phone', scope: 'write' });
  const auth = { authorization: `Bearer ${tk.data.token}` }; const jarKeep = jar; jar = '';
  const ph = await call('POST', '/api/life/health', { date: '2026-12-31', data: { steps: 9100, sleep: 7.5 } }, auth);
  check('الهاتف يرسل قياس الصحة بمفتاح كتابة', ph.status === 200, JSON.stringify(ph.data));
  check('والمفتاح لا يقرأ السجلات', (await call('GET', '/api/life/health', null, auth)).status === 403);
  check('ولا يكتب في جهات الاتصال', (await call('POST', '/api/life/contact', { title: 'x' }, auth)).status === 403);
  check('ولا يحذف', (await call('DELETE', `/api/life/health/${ph.data.id}`, null, auth)).status === 403);
  jar = jarKeep;
  check('المواقع: إضافة وقراءة', (await call('POST', '/api/sites', { url: `https://example-${Date.now()}.com` })).status === 200 && (await call('GET', '/api/sites')).data.sites.length > 0);
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
