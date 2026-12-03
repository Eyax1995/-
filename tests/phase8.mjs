// اختبارات لوحة الأداء: الأسابيع، مدة الإنجاز، عمر المفتوح، توزيع المساحات
//   node --no-warnings tests/phase8.mjs   (و BASE=http://localhost:8788 لاختبارات الخادم)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { stats, week } from '../functions/_lib/stats.js';

let passed = 0; let failed = 0;
const check = (name, cond, detail = '') => { if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name} ${detail}`); } };
const sqlite = new DatabaseSync(':memory:');
for (const f of readdirSync(new URL('../migrations/', import.meta.url)).filter((n) => n.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), async all() { return { results: sqlite.prepare(sql).all(...args) }; } });
const db = { prepare: (sql) => stmt(sql) };

// «الآن» ثابت: 2026-12-01 12:00 بتوقيت الرياض
const now = Date.parse('2026-12-01T09:00:00Z');
const at = (daysAgo) => new Date(now - daysAgo * 86400000).toISOString().slice(0, 19).replace('T', ' ');
const iso = (daysAgo) => new Date(now - daysAgo * 86400000).toISOString();
sqlite.exec("INSERT INTO spaces (name_ar, name_en, color) VALUES ('شخصي', 'Personal', '#3DDC97'), ('عمل', 'Work', '#7AA2FF'); INSERT INTO spaces (name_ar, name_en, archived) VALUES ('قديمة', 'Old', 1);");
const add = sqlite.prepare('INSERT INTO tasks (space_id, title, status, created_at, done_at, due) VALUES (?, ?, ?, ?, ?, ?)');
add.run(1, 'أُنجزت اليوم', 'done', at(4), iso(0), null);          // مدة 4 أيام، هذا الأسبوع
add.run(2, 'أُنجزت أمس', 'done', at(3), iso(1), null);           // مدة 2، هذا الأسبوع
add.run(2, 'الأسبوع الماضي', 'done', at(20), iso(9), null);       // مدة 11، الأسبوع السابق
add.run(null, 'قديمة جداً', 'done', at(200), iso(100), null);      // خارج النافذة
add.run(1, 'مفتوحة حديثة', 'next', at(2), null, '2026-12-05');
add.run(2, 'مفتوحة راكدة', 'inbox', at(30), null, '2026-11-20'); // متأخرة وراكدة
add.run(3, 'في مساحة مؤرشفة', 'doing', at(1), null, null);
add.run(1, 'ملغاة', 'cancelled', at(1), null, null);

const s = await stats(db, now);
check('ثمانية أسابيع والأخير يبدأ قبل 6 أيام', s.weeks.length === 8 && s.weeks[7].start === '2026-11-25', s.weeks[7].start);
check('المنجز هذا الأسبوع والسابق', s.done_7 === 2 && s.done_prev_7 === 1, `${s.done_7}/${s.done_prev_7}`);
check('المضاف في الأسبوع الأخير', s.weeks[7].created === 5, String(s.weeks[7].created));
check('مدة الإنجاز: الوسيط والمتوسط لآخر 30 يوماً', s.cycle_days.median === 4 && s.cycle_days.avg === 5.7 && s.cycle_days.n === 3, JSON.stringify(s.cycle_days));
check('المفتوح: العدد والعمر والراكد والمتأخر', s.open.count === 3 && s.open.avg_age === 11 && s.open.stale_14 === 1 && s.open.overdue === 1, JSON.stringify(s.open));
const by = Object.fromEntries(s.spaces.map((x) => [x.id, x]));
check('توزيع المساحات', by[1].open === 1 && by[1].done_30 === 1 && by[2].open === 1 && by[2].done_30 === 2, JSON.stringify(s.spaces));
check('المساحة المؤرشفة تُحسب مع «بلا مساحة»', by[0]?.open === 1 && !by[3]);
check('الملغاة لا تُحسب', s.open.count === 3);
const empty = await stats({ prepare: (sql) => ({ bind: () => ({ all: async () => ({ results: [] }) }), all: async () => ({ results: [] }) }) }, now);
check('بلا بيانات: لا قيم مختلقة', empty.cycle_days.median === null && empty.open.avg_age === null && empty.spaces.length === 0);

const w = await week(db, now);
check('ملخص الأسبوع: ما أُنجز في 7 أيام فقط، الأحدث أولاً', w.done_n === 2 && w.done[0].title === 'أُنجزت اليوم' && w.done[1].title === 'أُنجزت أمس', JSON.stringify(w));
for (let i = 0; i < 8; i++) add.run(1, `دفعة ${i}`, 'done', at(1), iso(0.5), null);
const w2 = await week(db, now);
check('ملخص الأسبوع: العدد كامل والقائمة 6', w2.done_n === 10 && w2.done.length === 6, `${w2.done_n}/${w2.done.length}`);
check('ملخص الأسبوع: لا ملغاة ولا مفتوحة', !w2.done.some((x) => ['ملغاة', 'مفتوحة حديثة'].includes(x.title)));

if (process.env.BASE) {
  console.log('واجهة الخادم');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  await call('POST', '/api/login', { password: process.env.PASS || 'long-password-1' });
  const r = await call('GET', '/api/stats');
  check('المسار يعيد اللوحة', r.status === 200 && r.data.weeks?.length === 8 && 'cycle_days' in r.data);
  const wk = await call('GET', '/api/week');
  check('مسار ملخص الأسبوع', wk.status === 200 && typeof wk.data.done_n === 'number' && Array.isArray(wk.data.done));
  const tok = await call('POST', '/api/tokens', { name: 'قراءة', scope: 'read' });
  const cj = jar; jar = '';
  check('مفتاح API لا يصل للوحة', (await call('GET', '/api/stats', null, { authorization: `Bearer ${tok.data.token}`, origin: 'https://x.example' })).status === 403);
  check('مفتاح API لا يصل لملخص الأسبوع', (await call('GET', '/api/week', null, { authorization: `Bearer ${tok.data.token}`, origin: 'https://x.example' })).status === 403);
  jar = cj; await call('DELETE', `/api/tokens/${tok.data.id}`);
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
