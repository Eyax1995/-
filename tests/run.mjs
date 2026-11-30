// اختبارات مركز القيادة
//   node --no-warnings tests/run.mjs            ← حلقة الوكيل على SQLite محلي
//   BASE=http://localhost:8788 node --no-warnings tests/run.mjs   ← + اختبارات HTTP على خادم التطوير
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { runAgent } from '../functions/_lib/agents.js';

let passed = 0; let failed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name} ${detail}`); }
}

// ——— محاكي D1 فوق node:sqlite ———
function d1(sqlite) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async first() { return sqlite.prepare(sql).get(...args) ?? null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const r = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } };
    },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.run())) };
}

async function agentLoop() {
  console.log('حلقة الوكيل');
  const sqlite = new DatabaseSync(':memory:');
  for (const f of readdirSync(new URL('../migrations/', import.meta.url)).filter((n) => n.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
  sqlite.exec(`
    INSERT INTO spaces (name_ar, name_en) VALUES ('أ', 'A'), ('ب', 'B');
    INSERT INTO tasks (space_id, title, status, due) VALUES (1, 'مهمة في النطاق', 'inbox', '2020-01-01');
    INSERT INTO tasks (space_id, title, status) VALUES (2, 'مهمة خارج النطاق', 'next');
    INSERT INTO agents (name, kind, space_id, autonomy) VALUES ('مقترِح', 'ai', 1, 'propose');
    INSERT INTO agents (name, kind, space_id, autonomy) VALUES ('منفِّذ', 'ai', 1, 'act');
    INSERT INTO agents (name, kind) VALUES ('راصد', 'rules');
  `);
  const db = d1(sqlite);
  const agent = (id) => sqlite.prepare('SELECT * FROM agents WHERE id = ?').get(id);

  // نموذج مزيّف: يقرأ، ثم يقترح (داخل النطاق وخارجه)، ثم يختم
  const script = () => {
    let turn = 0; const seen = [];
    const fn = async (params) => {
      seen.push(structuredClone(params));
      turn++;
      const use = (name, input) => ({ type: 'tool_use', id: `t${turn}${name}`, name, input });
      if (turn === 1) return { stop_reason: 'tool_use', usage: { input_tokens: 10, output_tokens: 5 }, content: [use('list_tasks', {})] };
      if (turn === 2) {
        return {
          stop_reason: 'tool_use', usage: { input_tokens: 10, output_tokens: 5 },
          content: [
            use('propose_task', { title: 'خطوة تالية', reason: 'ناقصة', priority: 1 }),
            use('propose_update', { task_id: 1, priority: 1, status: 'done', reason: 'متأخرة' }),
            use('propose_update', { task_id: 2, priority: 1, reason: 'خارج النطاق' }),
          ],
        };
      }
      if (turn === 3) return { stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 }, content: [use('post_note', { text: 'تم' })] };
      return { stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: 'انتهيت' }] };
    };
    fn.seen = seen;
    return fn;
  };

  const model = script();
  const r1 = await runAgent({}, db, agent(1), 'manual', model);
  check('الجولة تنتهي بنجاح وبملاحظة', r1.status === 'ok' && r1.summary === 'تم', JSON.stringify(r1));
  check('الطلب يحمل النموذج والبدائل ومستوى الجهد',
    model.seen[0].model === 'claude-opus-5-5' && model.seen[0].fallbacks === 'default'
    && model.seen[0].output_config.effort === 'medium' && !('temperature' in model.seen[0]) && !('tool_choice' in model.seen[0]));
  const listed = JSON.parse(model.seen[1].messages.at(-1).content[0].content);
  check('القراءة محصورة في نطاق الوكيل', listed.length === 1 && listed[0].id === 1, JSON.stringify(listed));
  const props = sqlite.prepare('SELECT * FROM proposals ORDER BY id').all();
  check('مقترحان فقط في الطابور (خارج النطاق مرفوض)', props.length === 2, String(props.length));
  check('الوكيل لا يستطيع إنهاء مهمة', !('status' in JSON.parse(props[1].payload)), props[1]?.payload);
  check('لا تغيير في المهام قبل الموافقة', sqlite.prepare('SELECT COUNT(*) n FROM tasks').get().n === 2
    && sqlite.prepare('SELECT priority FROM tasks WHERE id = 1').get().priority === 2);
  const results3 = model.seen[2].messages.at(-1).content;
  check('نتائج الأدوات كلها في رسالة واحدة', results3.length === 3 && results3.every((x) => x.type === 'tool_result'));
  const run1 = sqlite.prepare('SELECT * FROM runs WHERE id = ?').get(r1.run_id);
  check('الجولة تسجّل الاستهلاك والموعد التالي', run1.tokens_in === 22 && agent(1).next_run_at !== null);

  await runAgent({}, db, agent(1), 'manual', script());
  check('إعادة الجولة لا تكرر المقترحات', sqlite.prepare('SELECT COUNT(*) n FROM proposals').get().n === 2);

  await runAgent({}, db, agent(2), 'manual', script());
  check('وكيل «ينفّذ» يضيف المهمة مباشرة', sqlite.prepare("SELECT COUNT(*) n FROM tasks WHERE title = 'خطوة تالية'").get().n === 1);
  const t1 = sqlite.prepare('SELECT * FROM tasks WHERE id = 1').get();
  check('ويرفع الأولوية دون إنهاء المهمة', t1.priority === 1 && t1.status === 'inbox', JSON.stringify(t1));
  check('ومهمة خارج نطاقه لم تُمس', sqlite.prepare('SELECT priority FROM tasks WHERE id = 2').get().priority === 2);

  const skipped = await runAgent({}, db, agent(1), 'manual');
  check('بلا مفتاح: الجولة تُتخطّى بسبب صريح', skipped.status === 'skipped');

  const refused = await runAgent({}, db, agent(1), 'manual', async () => ({ stop_reason: 'refusal', content: [], usage: {} }));
  check('رفض النموذج يُسجَّل خطأً', refused.status === 'error');

  sqlite.exec("UPDATE tasks SET priority = 3 WHERE id = 1");
  const rules = await runAgent({}, db, agent(3), 'manual');
  check('الراصد يرصد المتأخر بلا ذكاء', rules.status === 'ok' && rules.summary.includes('متأخرة'), rules.summary);
  check('ويقترح رفع أولويته', sqlite.prepare("SELECT COUNT(*) n FROM proposals WHERE agent_id = 3").get().n === 1);
}

async function http(base) {
  console.log('واجهة الخادم');
  let jar = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) jar = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };

  check('بلا جلسة: الحالة مرفوضة', (await call('GET', '/api/state')).status === 401);
  const st = (await call('GET', '/api/status')).data;
  if (!st.setup) {
    check('مفتاح إعداد خاطئ مرفوض', (await call('POST', '/api/setup', { key: 'x', password: 'long-password-1' })).status === 403);
    check('كلمة مرور قصيرة مرفوضة', (await call('POST', '/api/setup', { key: 'dev-setup-key', password: 'short' })).status === 400);
    check('الإعداد الأول ينجح', (await call('POST', '/api/setup', { key: 'dev-setup-key', password: 'long-password-1', name: 'Eyad' })).status === 200);
  } else {
    check('الدخول ينجح', (await call('POST', '/api/login', { password: 'long-password-1' })).status === 200);
  }
  check('الإعداد لا يتكرر', (await call('POST', '/api/setup', { key: 'dev-setup-key', password: 'long-password-2' })).status === 409);

  let s = (await call('GET', '/api/state')).data;
  check('المساحات والوكلاء الأوليون موجودون', s.spaces?.length >= 4 && s.agents?.length >= 2);
  check('لا يتسرب تجزئة كلمة المرور', !JSON.stringify(s).includes('pass_hash'));

  const proj = await call('POST', '/api/projects', { title: 'مشروع علني', space_id: s.spaces[0].id, visibility: 'public', url: 'javascript:alert(1)' });
  check('إنشاء مشروع', proj.status === 201);
  const priv = await call('POST', '/api/projects', { title: 'مشروع خاص سري' });
  const t = await call('POST', '/api/tasks', { title: 'مهمة أولى', project_id: proj.data.id, due: '2020-01-01', priority: 3 });
  check('إنشاء مهمة', t.status === 201);
  check('عنوان فارغ مرفوض', (await call('POST', '/api/tasks', { title: '  ' })).status === 400);
  const upd = await call('PUT', `/api/tasks/${t.data.id}`, { status: 'doing', priority: 9, due: 'nonsense' });
  check('التعديل يتجاهل القيم غير الصحيحة', upd.data.task?.status === 'doing' && upd.data.task.priority === 3 && upd.data.task.due === null);

  s = (await call('GET', '/api/state')).data;
  const p = s.projects.find((x) => x.id === proj.data.id);
  check('رابط غير http يُرفض', p.url === null);
  check('المهمة ترث مساحة مشروعها', s.tasks.find((x) => x.id === t.data.id).space_id === s.spaces[0].id);

  await call('PUT', `/api/spaces/${s.spaces[0].id}`, { visibility: 'public' });
  const pub = (await fetch(base + '/api/public').then((r) => r.json()));
  check('العرض العام يُظهر العلني فقط', pub.projects.length === 1 && pub.projects[0].title === 'مشروع علني'
    && !JSON.stringify(pub).includes('سري') && !JSON.stringify(pub).includes('مهمة أولى'), JSON.stringify(pub).slice(0, 200));

  const hook = await call('POST', '/api/hooks', { name: 'اختبار' });
  check('إنشاء مفتاح استقبال', hook.status === 201 && /^[0-9a-f]{48}$/.test(hook.data.token));
  const inbound = await fetch(`${base}/api/hook/${hook.data.token}`, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://elsewhere.example' },
    body: JSON.stringify({ title: 'مهمة من نظام خارجي', status: 'done' }),
  });
  check('الاستقبال الخارجي ينشئ مهمة في الوارد', inbound.status === 201);
  check('مفتاح استقبال خاطئ = 404', (await fetch(`${base}/api/hook/${'0'.repeat(48)}`, { method: 'POST', body: '{}' })).status === 404);
  s = (await call('GET', '/api/state')).data;
  check('والمهمة الواردة لا تفرض حالتها', s.tasks.find((x) => x.title === 'مهمة من نظام خارجي')?.status === 'inbox');
  check('المفتاح لا يُخزَّن نصاً', !JSON.stringify(s.hooks).includes(hook.data.token));

  check('طلب من مصدر آخر مرفوض', (await call('POST', '/api/tasks', { title: 'x' }, { origin: 'https://evil.example' })).status === 403);
  check('نبضة بلا مفتاح مرفوضة', (await call('POST', '/api/cron/tick', null, { 'x-cron-key': 'wrong' })).status === 403);

  await call('PUT', `/api/tasks/${t.data.id}`, { status: 'next', priority: 3, due: '2020-01-01' });
  const tickRes = await call('POST', '/api/cron/tick', null, { 'x-cron-key': 'dev-cron-key' });
  check('النبضة تشغّل الوكلاء المستحقين', tickRes.status === 200 && tickRes.data.ran.length === 2, JSON.stringify(tickRes.data));
  check('وكيل الذكاء يُتخطّى بلا مفتاح', tickRes.data.ran.some((r) => r.status === 'skipped'));
  s = (await call('GET', '/api/state')).data;
  const prop = s.proposals.find((x) => x.payload.task_id === t.data.id);
  check('الراصد اقترح رفع أولوية المتأخرة', Boolean(prop) && prop.payload.priority === 1, JSON.stringify(s.proposals));
  check('الموافقة تطبّق المقترح', (await call('POST', `/api/proposals/${prop.id}/approve`)).status === 200);
  check('ولا تُحسم مرتين', (await call('POST', `/api/proposals/${prop.id}/reject`)).status === 409);
  s = (await call('GET', '/api/state')).data;
  check('الأولوية ارتفعت فعلاً', s.tasks.find((x) => x.id === t.data.id).priority === 1);
  check('نبضة ثانية لا تعيد التشغيل قبل الموعد', (await call('POST', '/api/cron/tick', null, { 'x-cron-key': 'dev-cron-key' })).data.ran.length === 0);

  check('حذف مهمة', (await call('DELETE', `/api/tasks/${t.data.id}`)).status === 200);
  check('حذف مشروع', (await call('DELETE', `/api/projects/${priv.data.id}`)).status === 200);
  check('كلمة مرور حالية خاطئة مرفوضة', (await call('POST', '/api/password', { current: 'nope', next: 'another-long-one' })).status === 403);
  check('الخروج ينهي الجلسة', (await call('POST', '/api/logout')).status === 200 && (await call('GET', '/api/state')).status === 401);
}

await agentLoop();
if (process.env.BASE) await http(process.env.BASE);
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
