// اختبارات ترتيب المساحات والمشاريع وأرشفة المنتهية (خادم فقط)
//   BASE=http://localhost:8788 node --no-warnings tests/phase9.mjs
let passed = 0; let failed = 0;
const check = (name, cond, detail = '') => { if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name} ${detail}`); } };
if (!process.env.BASE) { console.log('  (تُشغَّل مع BASE فقط)'); console.log('\n0 نجح · 0 فشل'); process.exit(0); }
const base = process.env.BASE; let jar = '';
const call = async (method, path, body, headers = {}) => {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const set = res.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
  return { status: res.status, data: await res.json().catch(() => ({})) };
};
await call('POST', '/api/login', { password: process.env.PASS || 'long-password-1' });
const mk = async (title, extra = {}) => (await call('POST', '/api/projects', { title, ...extra })).data.id;
const a = await mk('ترتيب أ'); const b = await mk('ترتيب ب'); const c = await mk('ترتيب ج', { status: 'done', visibility: 'public' }); const d = await mk('ترتيب د', { status: 'cancelled' });
check('ترتيب فارغ مرفوض', (await call('POST', '/api/projects/order', { ids: [] })).status === 400);
check('ترتيب بمعرّف غير موجود مرفوض', (await call('POST', '/api/projects/order', { ids: [a, 999999] })).status === 400);
check('حفظ الترتيب', (await call('POST', '/api/projects/order', { ids: [c, b, a, d] })).status === 200);
let st = (await call('GET', '/api/state')).data;
const order = st.projects.filter((p) => [a, b, c, d].includes(p.id)).map((p) => p.id);
check('الحالة ترجع بالترتيب المحفوظ', JSON.stringify(order) === JSON.stringify([c, b, a, d]), JSON.stringify(order));
const r = await call('POST', '/api/projects/archive-done');
check('أرشفة المنتهية تشمل المنجز والملغى فقط', r.status === 200 && r.data.archived >= 2);
st = (await call('GET', '/api/state')).data;
const get = (id) => st.projects.find((p) => p.id === id);
check('المنتهية مؤرشفة والنشطة لا', get(c).archived === 1 && get(d).archived === 1 && get(a).archived === 0 && get(b).archived === 0);
check('المؤرشفة تأتي آخراً', st.projects.findIndex((p) => p.id === c) > st.projects.findIndex((p) => p.id === a));
const pub = (await call('GET', '/api/public')).data;
check('المؤرشف يختفي من الصفحة العامة', !(pub.projects || []).some((p) => p.id === c));
check('استعادة مشروع', (await call('POST', `/api/projects/${c}/archive`, { archived: 0 })).status === 200 && (await call('GET', '/api/state')).data.projects.find((p) => p.id === c).archived === 0);
check('أرشفة مشروع واحد', (await call('POST', `/api/projects/${a}/archive`, { archived: 1 })).status === 200 && (await call('GET', '/api/state')).data.projects.find((p) => p.id === a).archived === 1);
check('الأرشفة لا تحذف المهام', (await call('POST', '/api/tasks', { title: 'مهمة مشروع مؤرشف', project_id: a })).status === 201);
const sp = (await call('GET', '/api/state')).data.spaces.map((s) => s.id);
if (sp.length >= 2) {
  const rev = [...sp].reverse();
  await call('POST', '/api/spaces/order', { ids: rev });
  check('ترتيب المساحات', JSON.stringify((await call('GET', '/api/state')).data.spaces.map((s) => s.id)) === JSON.stringify(rev));
  await call('POST', '/api/spaces/order', { ids: sp });
}
const tok = await call('POST', '/api/tokens', { name: 'كتابة', scope: 'write' });
const cj = jar; jar = '';
const as = { authorization: `Bearer ${tok.data.token}`, origin: 'https://x.example' };
check('مفتاح API لا يرتّب', (await call('POST', '/api/projects/order', { ids: [a, b] }, as)).status === 403);
check('ولا يؤرشف', (await call('POST', '/api/projects/archive-done', null, as)).status === 403 && (await call('POST', `/api/projects/${b}/archive`, {}, as)).status === 403);
jar = cj; await call('DELETE', `/api/tokens/${tok.data.id}`);
for (const id of [a, b, c, d]) await call('DELETE', `/api/projects/${id}`);
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
