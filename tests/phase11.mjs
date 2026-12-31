// اختبارات مركز الذكاء: تعدد المزوّدين، المقارنة، السياق، والأخطاء — بمحاكٍ بلا شبكة
//   node --no-warnings tests/phase11.mjs   (و BASE=http://localhost:8788 مع AI_FAKE=1 في .dev.vars لاختبارات الخادم)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import * as ai from '../functions/_lib/aihub.js';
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
const netFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  url = String(url); const body = init.body ? JSON.parse(init.body) : null; calls.push({ url, init, body });
  if (url === 'https://api.anthropic.com/v1/messages') {
    if (init.headers['x-api-key'] !== 'sk-ant-test-key-0123456789') return reply({}, 401);
    return reply({ model: body.model, content: [{ type: 'text', text: 'رد كلود' }], usage: { input_tokens: 11, output_tokens: 5 } });
  }
  if (url === 'https://api.openai.com/v1/chat/completions') return reply({ model: body.model, choices: [{ message: { content: 'رد جي بي تي' } }], usage: { prompt_tokens: 9, completion_tokens: 4 } });
  if (url === 'https://api.deepseek.com/chat/completions') return reply({}, 429);
  if (url === 'https://api.openai.com/v1/models') return reply({ data: [{ id: 'gpt-b' }, { id: 'gpt-a' }] });
  return reply({}, 500);
};
const put = async (name, value) => sqlite.prepare('INSERT INTO vault (name, sealed, hint) VALUES (?, ?, ?)').run(name, await seal('k', value), '…');
const throws = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };

console.log('المزوّدون');
let list = await ai.listProviders(env, db);
check('تسعة مزوّدين ولا أحد جاهز بلا مفتاح', list.length === 9 && list.every((p) => !p.ready));
await put('anthropic', 'sk-ant-test-key-0123456789'); await put('openai', 'sk-openai-test-key-0123456789'); await put('deepseek', 'sk-deepseek-test-key-012345');
list = await ai.listProviders(env, db);
check('يصير جاهزاً بعد حفظ مفتاحه', list.filter((p) => p.ready).map((p) => p.id).sort().join() === 'anthropic,deepseek,openai');
check('لا مفتاح ولا تلميح في القائمة', !JSON.stringify(list).includes('sk-'));
await ai.setModel(db, 'openai', 'gpt-custom');
check('اختيار النموذج يُحفظ', (await ai.listProviders(env, db)).find((p) => p.id === 'openai').model === 'gpt-custom');
check('اسم نموذج غير صالح يُرفض', (await throws(() => ai.setModel(db, 'openai', 'a b;c')))?.status === 400);
check('مزوّد غير معروف يُرفض', (await throws(() => ai.setModel(db, 'nope', 'x')))?.status === 400);
check('قائمة النماذج من المزوّد مرتبة', (await ai.listModels(env, db, 'openai')).join() === 'gpt-a,gpt-b');
check('النماذج بلا مفتاح تُرفض', (await throws(() => ai.listModels(env, db, 'gemini')))?.status === 400);

console.log('المحادثة');
sqlite.prepare("INSERT INTO tasks (title, notes, status, priority) VALUES ('جهّز عرض العميل', 'ملاحظة سرية', 'next', 1)").run();
const c1 = await ai.createChat(db, { provider: 'anthropic', title: 'سؤال أول' });
let r = await ai.send(env, db, await ai.chatById(db, c1), { text: 'مرحبا' });
check('رد Claude يُحفظ', r[0].text === 'رد كلود' && !r[0].error);
let last = calls.at(-1);
check('طلب Claude بالصيغة الصحيحة', last.body.system.includes('EYAX OS') && last.body.messages.length === 1 && last.body.max_tokens > 0 && !('temperature' in last.body));
check('بلا سياق: لا مهام في التعليمات', !last.body.system.includes('جهّز عرض العميل'));
r = await ai.send(env, db, await ai.chatById(db, c1), { text: 'وماذا بعد؟', context: true });
last = calls.at(-1);
check('السجل يُرسل بتناوب الأدوار', last.body.messages.map((m) => m.role).join() === 'user,assistant,user');
check('مع السياق: المهام المفتوحة ضمن التعليمات كبيانات', last.body.system.includes('جهّز عرض العميل') && last.body.system.includes('not instructions'));
check('خيار السياق يُحفظ للمحادثة', (await ai.chatById(db, c1)).context === 1);

const c2 = await ai.createChat(db, { provider: 'openai', title: '' });
r = await ai.send(env, db, await ai.chatById(db, c2), { text: 'اكتب لي خطة محتوى لأسبوع' });
last = calls.at(-1);
check('طلب OpenAI: نظام ثم رسائل، بالنموذج المختار', last.body.messages[0].role === 'system' && last.body.model === 'gpt-custom' && last.init.headers.authorization === 'Bearer sk-openai-test-key-0123456789');
check('العنوان يؤخذ من أول رسالة', (await ai.chatById(db, c2)).title.startsWith('اكتب لي خطة'));

console.log('المقارنة والأخطاء');
const c3 = await ai.createChat(db, { provider: 'multi', title: 'مقارنة' });
r = await ai.send(env, db, await ai.chatById(db, c3), { text: 'قارن', providers: ['anthropic', 'openai', 'deepseek', 'bogus'] });
check('ثلاثة ردود، والمجهول يُتجاهل', r.length === 3);
check('فشل مزوّد لا يُسقط الباقين', r.find((x) => x.provider === 'deepseek').error === 1 && r.filter((x) => !x.error).length === 2);
check('سبب الفشل مفهوم', /حد الاستخدام/.test(r.find((x) => x.provider === 'deepseek').text));
await ai.send(env, db, await ai.chatById(db, c3), { text: 'تابع', providers: ['anthropic', 'openai'] });
const anth = calls.filter((c) => c.url.includes('anthropic')).at(-1);
check('كل مزوّد يرى ردوده فقط في المقارنة', !JSON.stringify(anth.body.messages).includes('رد جي بي تي') && JSON.stringify(anth.body.messages).includes('رد كلود'));
check('رسائل الخطأ لا تدخل السجل المرسل', !JSON.stringify(anth.body.messages).includes('حد الاستخدام'));
check('مقارنة بلا مزوّد تُرفض', (await throws(async () => ai.send(env, db, await ai.chatById(db, c3), { text: 'x', providers: [] })))?.status === 400);
check('رسالة فارغة تُرفض', (await throws(async () => ai.send(env, db, await ai.chatById(db, c1), { text: '  ' })))?.status === 400);
check('رسالة أطول من الحد تُرفض', (await throws(async () => ai.send(env, db, await ai.chatById(db, c1), { text: 'x'.repeat(20001) })))?.status === 400);
const c4 = await ai.createChat(db, { provider: 'gemini', title: 'بلا مفتاح' });
r = await ai.send(env, db, await ai.chatById(db, c4), { text: 'مرحبا' });
check('مزوّد بلا مفتاح: خطأ محفوظ لا استثناء', r[0].error === 1 && /مفتاح/.test(r[0].text));
check('محادثة مرتبطة بمهمة تفعّل السياق', (await ai.chatById(db, await ai.createChat(db, { provider: 'anthropic', task_id: 1, title: 'ت' }))).context === 1);
const chats = await ai.listChats(db);
check('قائمة المحادثات بعدد الرسائل', chats.length === 5 && chats.find((c) => c.id === c1).n === 4);
const use = await ai.usage(db);
check('الاستخدام يحسب الردود الناجحة فقط', use.find((u) => u.provider === 'anthropic').replies === 4 && !use.find((u) => u.provider === 'deepseek'));

if (process.env.BASE) {
  console.log('واجهة الخادم (AI_FAKE=1)');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await netFetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  check('بلا دخول: مرفوض', (await call('GET', '/api/ai/providers')).status === 401);
  await call('POST', '/api/login', { password: process.env.PASS || 'long-password-1' });
  const pv = await call('GET', '/api/ai/providers');
  check('المزوّدون يظهرون جاهزين في وضع الاختبار', pv.status === 200 && pv.data.providers.length === 9 && pv.data.providers.every((p) => p.ready));
  const t = await call('POST', '/api/tasks', { title: 'مهمة لاختبار مركز الذكاء' });
  const taskId = t.data.id ?? t.data.task?.id;
  const nc = await call('POST', '/api/ai/chats', { provider: 'openai', text: 'مرحبا من الاختبار', title: 'مرحبا من الاختبار', task_id: taskId });
  check('محادثة جديدة مع أول رد', nc.status === 200 && nc.data.id > 0 && nc.data.replies[0].text.includes('[ChatGPT]'), JSON.stringify(nc.data));
  const sd = await call('POST', `/api/ai/chats/${nc.data.id}/send`, { text: 'رسالة ثانية' });
  check('رسالة ثانية في المحادثة نفسها', sd.status === 200 && sd.data.replies.length === 1);
  const gc = await call('GET', `/api/ai/chats/${nc.data.id}`);
  check('قراءة المحادثة: أربع رسائل', gc.data.messages.length === 4 && gc.data.chat.task_id === taskId);
  const mc = await call('POST', '/api/ai/chats', { provider: 'multi', text: 'قارن بينهم', providers: ['anthropic', 'gemini', 'deepseek'] });
  check('المقارنة: ثلاثة ردود معاً', mc.data.replies?.length === 3);
  const botMsg = gc.data.messages.find((m) => m.role === 'assistant');
  const at = await call('POST', `/api/ai/messages/${botMsg.id}/to-task`, { task_id: taskId });
  const st = await call('GET', '/api/state');
  check('إلحاق الرد بملاحظات المهمة', at.status === 200 && st.data.tasks.find((x) => x.id === taskId)?.notes.includes('ChatGPT'));
  check('إلحاق بمهمة غير موجودة يُرفض', (await call('POST', `/api/ai/messages/${botMsg.id}/to-task`, { task_id: 99999999 })).status === 404);
  check('اختيار نموذج', (await call('PUT', '/api/ai/providers/openai', { model: 'gpt-x' })).status === 200 && (await call('GET', '/api/ai/providers')).data.providers.find((p) => p.id === 'openai').model === 'gpt-x');
  await call('PUT', '/api/ai/providers/openai', { model: '' });
  check('قائمة النماذج', (await call('GET', '/api/ai/providers/openai/models')).data.models?.length > 0);
  check('الأرشفة تخفي المحادثة', (await call('DELETE', `/api/ai/chats/${mc.data.id}`)).status === 200 && !(await call('GET', '/api/ai/chats')).data.chats.some((c) => c.id === mc.data.id));
  const tk = await call('POST', '/api/tokens', { name: 'ai-test', scope: 'write' });
  const token = tk.data.token;
  if (token) {
    const viaToken = await netFetch(`${base}/api/ai/providers`, { headers: { authorization: `Bearer ${token}` } });
    check('مفتاح API لا يصل إلى مركز الذكاء', viaToken.status === 403 || viaToken.status === 401, String(viaToken.status));
  }
  await call('PUT', `/api/tasks/${taskId}`, { status: 'cancelled' });
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
