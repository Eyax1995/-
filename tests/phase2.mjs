// اختبارات المرحلة الثانية: التكرار، الهوكات الصادرة، مفاتيح API، التقارير، التصدير
//   node --no-warnings tests/phase2.mjs   (و BASE=http://localhost:8788 لاختبارات الخادم على قاعدة سبق إعدادها)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { nextDue, updateTask, createTask, cleanChecklist } from '../functions/_lib/work.js';
import { dispatch, publicHttpsUrl, matches } from '../functions/_lib/outhooks.js';
import { runAgent } from '../functions/_lib/agents.js';
import { hmacHex } from '../functions/_lib/core.js';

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

console.log('التكرار');
check('يومي', nextDue('2026-11-28', 'daily', '2026-11-28') === '2026-11-29');
check('أسبوعي من موعد قادم', nextDue('2026-12-05', 'weekly', '2026-11-28') === '2026-12-12');
check('متأخرة تُحسب من اليوم', nextDue('2026-11-01', 'weekly', '2026-11-28') === '2026-12-05');
check('شهري ينضبط على آخر الشهر', nextDue('2027-01-31', 'monthly', '2027-01-31') === '2027-02-28');
check('أيام العمل تتخطى الجمعة والسبت', nextDue('2026-11-26', 'weekdays', '2026-11-26') === '2026-11-29');
const tid = await createTask(db, { title: 'تقرير أسبوعي', repeat: 'weekly', due: '2030-01-01', priority: 1 }, 'owner');
await updateTask(db, tid, { status: 'done' }, 'owner');
const rows = sqlite.prepare("SELECT * FROM tasks WHERE title = 'تقرير أسبوعي' ORDER BY id").all();
check('الإنجاز يولّد النسخة التالية مرة واحدة', rows.length === 2 && rows[0].repeat === null && rows[1].repeat === 'weekly'
  && rows[1].due === '2030-01-08' && rows[1].status === 'next' && rows[1].priority === 1, JSON.stringify(rows.map((r) => [r.status, r.due, r.repeat])));
await updateTask(db, tid, { notes: 'x' }, 'owner');
check('تعديل المنجزة لا يولّد نسخة أخرى', sqlite.prepare("SELECT COUNT(*) n FROM tasks WHERE title = 'تقرير أسبوعي'").get().n === 2);
check('قيمة تكرار غير معروفة تُهمل', (await updateTask(db, rows[1].id, { repeat: 'hourly' }, 'owner')).repeat === null);

console.log('الهوكات الصادرة');
check('http مرفوض', publicHttpsUrl('http://example.com/x') === null);
check('عنوان IP مرفوض', publicHttpsUrl('https://10.0.0.5/x') === null && publicHttpsUrl('https://[::1]/x') === null);
check('localhost والأسماء الداخلية مرفوضة', publicHttpsUrl('https://localhost/x') === null && publicHttpsUrl('https://db.internal/x') === null);
check('بيانات دخول في الرابط مرفوضة', publicHttpsUrl('https://a:b@example.com/') === null);
check('رابط عام مقبول', publicHttpsUrl('https://hook.eu1.make.com/abc') === 'https://hook.eu1.make.com/abc');
check('مطابقة الأحداث', matches('*', 'task.done') && matches('task.*', 'task.done') && !matches('task.*', 'report.create') && matches('a.b,report.create', 'report.create'));

sqlite.exec("DELETE FROM feed");
sqlite.exec("INSERT INTO feed (actor, kind, text) VALUES ('owner', 'task.create', 'قديم')");
check('بلا مشتركين: المؤشر يتقدم ولا إرسال', await dispatch(db, async () => { throw new Error('must not send'); }) === 0);
sqlite.exec("INSERT INTO out_hooks (name, url, secret, events) VALUES ('كل شيء', 'https://a.example/h', 's1', '*'), ('المهام', 'https://b.example/h', 's2', 'task.*')");
sqlite.exec("INSERT INTO feed (actor, kind, text, ref) VALUES ('owner', 'task.done', 'أُنجزت', 'task:1'), ('agent:1', 'report.create', 'تقرير', 'report:1')");
const sentTo = [];
const fake = async (url, init) => { sentTo.push([url, init]); return { status: 200 }; };
const n = await dispatch(db, fake);
check('الأحداث القديمة لا تُرسل والجديدة تُرسل حسب الاشتراك', n === 3 && sentTo.filter(([u]) => u.includes('a.example')).length === 2
  && sentTo.filter(([u]) => u.includes('b.example')).length === 1, String(n));
const [, init] = sentTo[0];
check('التوقيع HMAC صحيح على الجسم', init.headers['x-eyax-signature'] === `sha256=${await hmacHex('s1', init.body)}` && JSON.parse(init.body).event === 'task.done');
check('لا إعادة إرسال', await dispatch(db, fake) === 0);
sqlite.exec("INSERT INTO feed (actor, kind, text) VALUES ('owner', 'task.create', 'جديد')");
await dispatch(db, async () => ({ status: 500 }));
const h = sqlite.prepare('SELECT fails, last_status, enabled FROM out_hooks WHERE id = 1').get();
check('الإخفاق يُسجَّل ولا يوقف الهوك من أول مرة', h.fails === 1 && h.last_status === 500 && h.enabled === 1);
sqlite.exec("UPDATE out_hooks SET fails = 19; INSERT INTO feed (actor, kind, text) VALUES ('owner', 'task.create', 'آخر')");
await dispatch(db, async () => { throw new Error('down'); });
check('عشرون إخفاقاً توقف الهوك', sqlite.prepare('SELECT enabled FROM out_hooks WHERE id = 1').get().enabled === 0);

console.log('الوكيل: تقرير وبحث');
sqlite.exec("INSERT INTO agents (name, kind, web) VALUES ('باحث', 'ai', 1), ('عادي', 'ai', 0)");
const seen = [];
const model = () => { let turn = 0; return async (p) => { seen.push(structuredClone(p)); turn++;
  if (turn === 1) return { stop_reason: 'tool_use', usage: {}, content: [{ type: 'tool_use', id: 'a', name: 'write_report', input: { title: 'موجز', body: 'سطر\nسطر' } }, { type: 'tool_use', id: 'b', name: 'post_note', input: { text: 'كتبت الموجز' } }] };
  return { stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: 'تم' }] }; }; };
const ag = (name) => sqlite.prepare('SELECT * FROM agents WHERE name = ?').get(name);
const r = await runAgent({}, db, ag('باحث'), 'manual', model());
check('التقرير يُحفظ ويُسجَّل', r.status === 'ok' && sqlite.prepare("SELECT body FROM reports WHERE title = 'موجز'").get()?.body === 'سطر\nسطر'
  && sqlite.prepare("SELECT COUNT(*) n FROM feed WHERE kind = 'report.create'").get().n === 2);
check('البحث في الويب للوكيل المفعَّل له فقط', seen[0].tools.some((x) => x.type === 'web_search_20260209'));
seen.length = 0;
await runAgent({}, db, ag('عادي'), 'ask', model(), 'أضف مهمة');
check('وغير المفعَّل بلا بحث، والطلب المباشر يصل النموذج', !seen[0].tools.some((x) => x.type) && seen[0].messages[0].content.includes('أضف مهمة') && seen[0].messages[0].content.includes('asking you directly'));

console.log('خطوات المهمة');
check('تنظيف: نص فارغ يُسقط، والحالة 0/1', cleanChecklist([{ t: ' أ ', d: true }, { t: '' }, 'ب']) === JSON.stringify([{ t: 'أ', d: 1 }, { t: 'ب', d: 0 }]));
check('قائمة فارغة أو غير صالحة = بلا خطوات', cleanChecklist([]) === null && cleanChecklist('x{') === null && cleanChecklist(5) === null);
check('حد 30 خطوة و200 حرف', JSON.parse(cleanChecklist(Array.from({ length: 40 }, () => ({ t: 'س'.repeat(300) })))).length === 30
  && JSON.parse(cleanChecklist([{ t: 'س'.repeat(300) }]))[0].t.length === 200);
const cid = await createTask(db, { title: 'إطلاق حملة', checklist: [{ t: 'النص' }, { t: 'التصميم', d: 1 }], repeat: 'weekly', due: '2030-02-01' }, 'owner');
check('الخطوات تُحفظ مع المهمة', JSON.parse(sqlite.prepare('SELECT checklist FROM tasks WHERE id = ?').get(cid).checklist).length === 2);
await updateTask(db, cid, { checklist: [{ t: 'النص', d: 1 }, { t: 'التصميم', d: 1 }] }, 'owner');
check('شطب الخطوات يُحفظ', JSON.parse(sqlite.prepare('SELECT checklist FROM tasks WHERE id = ?').get(cid).checklist).every((x) => x.d === 1));
await updateTask(db, cid, { title: 'إطلاق حملة' }, 'owner');
check('تعديل لا يمس الخطوات لا يمحوها', sqlite.prepare('SELECT checklist FROM tasks WHERE id = ?').get(cid).checklist !== null);
await updateTask(db, cid, { status: 'done' }, 'owner');
const nextRow = sqlite.prepare("SELECT * FROM tasks WHERE title = 'إطلاق حملة' AND id != ?").get(cid);
check('النسخة المتكررة تبدأ بخطوات غير مشطوبة', JSON.parse(nextRow.checklist).every((x) => x.d === 0) && JSON.parse(nextRow.checklist).length === 2);
await updateTask(db, cid, { checklist: [] }, 'owner');
check('حذف كل الخطوات = NULL', sqlite.prepare('SELECT checklist FROM tasks WHERE id = ?').get(cid).checklist === null);

if (process.env.BASE) {
  console.log('واجهة الخادم');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})), headers: res.headers };
  };
  await call('POST', '/api/login', { password: process.env.PASS || 'long-password-1' });
  const s = (await call('GET', '/api/state')).data;
  check('الحالة تحمل الحقول الجديدة', Array.isArray(s.reports) && Array.isArray(s.out_hooks) && Array.isArray(s.tokens));
  check('طلب المساعد بلا مفتاح = 503 بسبب واضح', (await call('POST', '/api/ask', { text: 'مرحبا' })).status === 503);
  check('هوك صادر برابط داخلي مرفوض', (await call('POST', '/api/outhooks', { name: 'x', url: 'https://127.0.0.1/a' })).status === 400);
  const oh = await call('POST', '/api/outhooks', { name: 'اختبار', url: 'https://example.com/hook', events: 'task.*, bad event!!, report.create' });
  check('إنشاء هوك صادر يعيد السر مرة', oh.status === 201 && /^[0-9a-f]{48}$/.test(oh.data.secret));
  const s2 = (await call('GET', '/api/state')).data;
  check('السر لا يظهر في الحالة والأحداث منقّاة', !JSON.stringify(s2).includes(oh.data.secret) && s2.out_hooks[0].events === 'task.*,report.create', s2.out_hooks[0]?.events);
  await call('DELETE', `/api/outhooks/${oh.data.id}`);

  const ro = await call('POST', '/api/tokens', { name: 'قراءة', scope: 'read' });
  const rw = await call('POST', '/api/tokens', { name: 'كتابة', scope: 'write' });
  check('إنشاء مفاتيح API', ro.status === 201 && /^ex_[0-9a-f]{48}$/.test(rw.data.token));
  const cookieJar = jar; jar = '';
  const as = (tok) => ({ authorization: `Bearer ${tok}`, origin: 'https://elsewhere.example' });
  check('مفتاح خاطئ = 401', (await call('GET', '/api/state', null, as(`ex_${'0'.repeat(48)}`))).status === 401);
  check('مفتاح القراءة يقرأ', (await call('GET', '/api/state', null, as(ro.data.token))).status === 200);
  check('ولا يكتب', (await call('POST', '/api/tasks', { title: 'x' }, as(ro.data.token))).status === 403);
  const made = await call('POST', '/api/tasks', { title: 'مهمة من وكيل خارجي', repeat: 'daily' }, as(rw.data.token));
  check('مفتاح الكتابة يضيف مهمة', made.status === 201);
  check('ويعدّلها', (await call('PUT', `/api/tasks/${made.data.id}`, { status: 'next' }, as(rw.data.token))).data.task?.status === 'next');
  for (const [m, p, b] of [['DELETE', `/api/tasks/${made.data.id}`], ['POST', '/api/agents', { name: 'x' }], ['POST', '/api/tokens', { name: 'x' }],
    ['POST', '/api/password', { current: 'a', next: 'b' }], ['GET', '/api/export'], ['POST', '/api/ask', { text: 'x' }], ['POST', '/api/agents/1/run'], ['POST', '/api/proposals/1/approve'], ['POST', '/api/hooks', { name: 'x' }], ['POST', '/api/outhooks', { name: 'x', url: 'https://example.com' }]]) {
    const res = await call(m, p, b, as(rw.data.token));
    check(`مفتاح الكتابة ممنوع من ${m} ${p.split('/').slice(2, 3)}`, res.status === 403, String(res.status));
  }
  jar = cookieJar;
  const s3 = (await call('GET', '/api/state')).data;
  const tk = s3.tasks.find((x) => x.id === made.data.id);
  check('المهمة منسوبة للمفتاح ومتكررة', tk.source.startsWith('api:') && tk.repeat === 'daily');
  const ex = await call('GET', '/api/export');
  check('التصدير بلا أسرار', ex.status === 200 && Array.isArray(ex.data.tasks) && !/pass_hash|token_hash|secret/.test(JSON.stringify(ex.data)));
  const ag2 = await call('POST', '/api/agents', { name: 'بحث', web: true });
  const s4 = (await call('GET', '/api/state')).data;
  check('حقل البحث في الويب يُحفظ', s4.agents.find((a) => a.id === ag2.data.id)?.web === 1);
  for (const id of [ro.data.id, rw.data.id]) await call('DELETE', `/api/tokens/${id}`);
  await call('DELETE', `/api/tasks/${made.data.id}`); await call('DELETE', `/api/agents/${ag2.data.id}`);
  check('مفتاح محذوف لا يعمل', (await call('GET', '/api/state', null, { authorization: `Bearer ${rw.data.token}`, cookie: '' })).status === 401);
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
