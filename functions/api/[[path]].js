// موجّه كل طلبات /api/*
import {
  json, fail, HttpError, readBody, sha256, randomToken, hashPassword, safeEqual, openSession, sessionOwner,
  cookie, str, optStr, oneOf, intOrNull, dateOrNull, colorOr, httpUrlOrNull, log,
} from '../_lib/core.js';
import { createTask, updateTask, applyProposal } from '../_lib/work.js';
import { runAgent, tick, claudeKey } from '../_lib/agents.js';
import { dispatch, publicHttpsUrl } from '../_lib/outhooks.js';
import { newSecret, verifyTotp, seal, unseal } from '../_lib/totp.js';
import { applyAny } from '../_lib/actions.js';
import { cfOverview, cfDeploy, hubOverview } from '../_lib/connectors.js';
import * as social from '../_lib/social.js';
import { stats, week } from '../_lib/stats.js';
import { wantsEnglish, tr } from '../_lib/i18n.js';
import * as ai from '../_lib/aihub.js';
import * as life from '../_lib/life.js';
import {
  clientConfig, makeState, readState, authUrl, connect, accountsFor, accountById, listEvents, listInbox, createEvent, revoke,
} from '../_lib/google.js';

const VIS = ['private', 'public'];
const PROJECT_STATUS = ['idea', 'active', 'paused', 'done', 'cancelled'];

const all = (db, sql, ...args) => db.prepare(sql).bind(...args).all().then((r) => r.results);
const first = (db, sql, ...args) => db.prepare(sql).bind(...args).first();
const run = (db, sql, ...args) => db.prepare(sql).bind(...args).run();

async function ipHash(request) {
  return sha256(`ip:${request.headers.get('cf-connecting-ip') || 'local'}`);
}

async function throttle(db, request) {
  const ip = await ipHash(request);
  const row = await first(db,
    "SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND at > datetime('now', '-15 minutes')", ip);
  if (row.n >= 5) fail(429, 'محاولات كثيرة. حاول بعد ربع ساعة');
  return ip;
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

// ——— مسارات عامة ———

async function publicData(db) {
  const spaces = await all(db,
    "SELECT id, name_ar, name_en, color FROM spaces WHERE visibility = 'public' AND archived = 0 ORDER BY sort, id");
  const projects = await all(db,
    `SELECT p.id, p.space_id, p.title, p.summary, p.status, p.due, p.url,
            (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status != 'cancelled') AS total,
            (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') AS done
       FROM projects p WHERE p.visibility = 'public' AND p.status != 'cancelled' AND p.archived = 0 ORDER BY p.status, p.sort, p.id DESC`);
  const agents = await first(db, 'SELECT COUNT(*) AS n FROM agents WHERE enabled = 1');
  const done = await first(db,
    "SELECT COUNT(*) AS n FROM tasks WHERE status = 'done' AND done_at > datetime('now', '-30 days')");
  return { spaces, projects, stats: { agents: agents.n, done_30d: done.n } };
}

async function setup(env, db, request) {
  if (await first(db, 'SELECT id FROM owner WHERE id = 1')) fail(409, 'الحساب مُعدّ من قبل');
  if (!env.SETUP_KEY) fail(503, 'مفتاح الإعداد SETUP_KEY غير مضبوط في الخادم');
  await throttle(db, request);
  const body = await readBody(request);
  if (!safeEqual(await sha256(str(body.key, 200)), await sha256(env.SETUP_KEY))) {
    await run(db, 'INSERT INTO login_attempts (ip_hash) VALUES (?)', await ipHash(request));
    fail(403, 'مفتاح الإعداد غير صحيح');
  }
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 10) fail(400, 'كلمة المرور عشرة أحرف على الأقل');
  const salt = randomToken(16);
  await run(db, 'INSERT INTO owner (id, name, pass_hash, pass_salt) VALUES (1, ?, ?, ?)',
    str(body.name, 60) || 'Eyad', await hashPassword(password, salt), salt);

  await db.batch([
    db.prepare("INSERT INTO spaces (name_ar, name_en, color, sort) VALUES ('نُبل وابتكار للتسويق', 'Nubl & Ebtikar Marketing', '#FF5A36', 1)"),
    db.prepare("INSERT INTO spaces (name_ar, name_en, color, sort) VALUES ('مروج الحجاز', 'Morooj Al-Hijaz', '#3DDC97', 2)"),
    db.prepare("INSERT INTO spaces (name_ar, name_en, color, sort) VALUES ('مشاريع جديدة', 'New ventures', '#F2B84B', 3)"),
    db.prepare("INSERT INTO spaces (name_ar, name_en, color, sort) VALUES ('شخصي', 'Personal', '#7AA2FF', 4)"),
    db.prepare(`INSERT INTO agents (name, role, kind, mission, every_minutes, color)
      VALUES ('الراصد', 'يراقب المواعيد والركود', 'rules', NULL, 60, '#3DDC97')`),
    db.prepare(`INSERT INTO agents (name, role, kind, mission, every_minutes, color)
      VALUES ('مدير المكتب', 'يرتّب الأولويات ويحوّل الغامض إلى خطوة تالية', 'ai',
      'راجع كل المهام المفتوحة. حوّل أي مهمة غامضة في الوارد إلى خطوة تالية واضحة، ونبّهني لأي تعارض في المواعيد أو مشروع نشط بلا مهمة تالية.',
      360, '#FF5A36')`),
  ]);
  await log(db, 'system', 'system.setup', 'أُعدّ مركز القيادة');
  return json({ ok: true }, 200, { 'set-cookie': await openSession(db, request, 'setup') });
}

// يتحقق من العامل الثاني: رمز التطبيق، أو رمز استرداد يُستهلك مرة واحدة
async function secondFactor(env, db, owner, code) {
  const given = str(code, 40).replace(/[\s-]/g, '').toLowerCase();
  if (!given) return false;
  if (/^\d{6}$/.test(given)) {
    if (!env.ENC_KEY) fail(503, 'مفتاح التشفير غير مضبوط في الخادم');
    const step = await verifyTotp(await unseal(env.ENC_KEY, owner.totp_secret), given, owner.totp_step);
    if (!step) return false;
    await run(db, 'UPDATE owner SET totp_step = ? WHERE id = 1', step);
    return true;
  }
  const used = await run(db, "UPDATE recovery_codes SET used_at = datetime('now') WHERE code_hash = ? AND used_at IS NULL",
    await sha256(`rc:${given}`));
  return used.meta.changes === 1;
}

async function login(env, db, request) {
  const ip = await throttle(db, request);
  const body = await readBody(request);
  const owner = await first(db, 'SELECT pass_hash, pass_salt, totp_on, totp_secret, totp_step FROM owner WHERE id = 1');
  if (!owner) fail(409, 'لم يُعدّ الحساب بعد');
  const given = await hashPassword(typeof body.password === 'string' ? body.password : '', owner.pass_salt);
  if (!safeEqual(given, owner.pass_hash)) {
    await run(db, 'INSERT INTO login_attempts (ip_hash) VALUES (?)', ip);
    fail(401, 'كلمة المرور غير صحيحة');
  }
  if (owner.totp_on) {
    if (!str(body.code, 40)) fail(401, 'أدخل رمز التحقق من تطبيق المصادقة', { need_code: true });
    if (!(await secondFactor(env, db, owner, body.code))) {
      await run(db, 'INSERT INTO login_attempts (ip_hash) VALUES (?)', ip);
      fail(401, 'رمز التحقق غير صحيح', { need_code: true });
    }
  }
  return json({ ok: true }, 200, { 'set-cookie': await openSession(db, request, str(body.label, 60)) });
}

async function hookIn(db, request, token) {
  if (!/^[0-9a-f]{48}$/.test(token || '')) fail(404, 'غير موجود');
  const hook = await first(db, 'SELECT * FROM hooks WHERE token_hash = ? AND enabled = 1', await sha256(token));
  if (!hook) fail(404, 'غير موجود');
  const recent = await first(db,
    "SELECT COUNT(*) AS n FROM tasks WHERE source = ? AND created_at > datetime('now', '-1 hour')", `hook:${hook.id}`);
  if (recent.n >= 60) fail(429, 'تجاوز الحد: 60 مهمة في الساعة');
  const body = await readBody(request);
  const id = await createTask(db, {
    title: body.title, notes: body.notes, due: body.due, priority: body.priority,
    space_id: hook.space_id, status: 'inbox',
  }, `hook:${hook.id}`, `hook:${hook.id}`);
  await run(db, "UPDATE hooks SET uses = uses + 1, last_used_at = datetime('now') WHERE id = ?", hook.id);
  return json({ ok: true, task_id: id }, 201);
}

// ——— مسارات المالك ———

async function state(env, db) {
  const [spaces, projects, tasks, agents, proposals, feed, links, hooks, reports, outHooks, tokens, google] = await Promise.all([
    all(db, 'SELECT * FROM spaces WHERE archived = 0 ORDER BY sort, id'),
    all(db,
      `SELECT p.*,
              (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status != 'cancelled') AS total,
              (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') AS done,
              (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id) AS notes
         FROM projects p ORDER BY p.archived, p.sort, p.id DESC`),
    all(db,
      `SELECT * FROM tasks WHERE status IN ('inbox','next','doing','waiting')
          OR (status IN ('done','cancelled') AND updated_at > datetime('now', '-14 days'))
        ORDER BY priority, due IS NULL, due, id DESC`),
    all(db,
      `SELECT a.*, (SELECT status FROM runs r WHERE r.agent_id = a.id ORDER BY r.id DESC LIMIT 1) AS last_status,
              (SELECT summary FROM runs r WHERE r.agent_id = a.id ORDER BY r.id DESC LIMIT 1) AS last_summary
         FROM agents a WHERE a.hidden = 0 ORDER BY a.id`),
    all(db,
      `SELECT pr.*, a.name AS agent_name, t.title AS task_title
         FROM proposals pr LEFT JOIN agents a ON a.id = pr.agent_id
         LEFT JOIN tasks t ON t.id = json_extract(pr.payload, '$.task_id')
        WHERE pr.status = 'pending' ORDER BY pr.id DESC LIMIT 100`),
    all(db, 'SELECT * FROM feed ORDER BY id DESC LIMIT 60'),
    all(db, 'SELECT * FROM links ORDER BY id DESC'),
    all(db, 'SELECT id, name, space_id, enabled, last_used_at, uses, created_at FROM hooks ORDER BY id DESC'),
    all(db,
      `SELECT r.id, r.agent_id, r.title, r.created_at, a.name AS agent_name
         FROM reports r LEFT JOIN agents a ON a.id = r.agent_id ORDER BY r.id DESC LIMIT 30`),
    all(db, 'SELECT id, name, url, events, enabled, fails, last_status, last_at FROM out_hooks ORDER BY id DESC'),
    all(db, 'SELECT id, name, scope, last_used_at, created_at FROM api_tokens ORDER BY id DESC'),
    all(db, 'SELECT id, email, label, space_id, status, created_at FROM google_accounts ORDER BY id'),
  ]);
  const owner = await first(db, 'SELECT name FROM owner WHERE id = 1');
  return json({
    owner, spaces, projects, tasks, agents, feed, links, hooks, reports, out_hooks: outHooks, tokens, google,
    proposals: proposals.map((p) => ({ ...p, payload: JSON.parse(p.payload) })),
    vault: await all(db, 'SELECT name, hint, updated_at FROM vault ORDER BY name'),
    flags: { ai: Boolean(await claudeKey(env, db)), cron: Boolean(env.CRON_KEY), vault: Boolean(env.ENC_KEY),
      totp: Boolean((await first(db, 'SELECT totp_on FROM owner WHERE id = 1'))?.totp_on) },
  });
}

function spaceFields(b, cur = {}) {
  const name_ar = 'name_ar' in b ? str(b.name_ar, 80) : cur.name_ar;
  const name_en = 'name_en' in b ? str(b.name_en, 80) : cur.name_en;
  if (!name_ar && !name_en) fail(400, 'اسم المساحة مطلوب');
  return [name_ar || name_en, name_en || name_ar, colorOr(b.color, cur.color || '#17C3B2'),
    oneOf(b.visibility, VIS, cur.visibility || 'private')];
}

async function projectFields(db, b, cur = {}) {
  const title = 'title' in b ? str(b.title, 200) : cur.title;
  if (!title) fail(400, 'اسم المشروع مطلوب');
  let spaceId = 'space_id' in b ? intOrNull(b.space_id) : cur.space_id;
  if (spaceId && !(await first(db, 'SELECT id FROM spaces WHERE id = ?', spaceId))) spaceId = null;
  return [spaceId || null, title, 'summary' in b ? optStr(b.summary, 1000) : cur.summary || null,
    oneOf(b.status, PROJECT_STATUS, cur.status || 'active'), oneOf(b.visibility, VIS, cur.visibility || 'private'),
    'due' in b ? dateOrNull(b.due) : cur.due || null, 'url' in b ? httpUrlOrNull(b.url) : cur.url || null];
}

async function agentFields(db, b, cur = {}) {
  const name = 'name' in b ? str(b.name, 60) : cur.name;
  if (!name) fail(400, 'اسم الوكيل مطلوب');
  let spaceId = 'space_id' in b ? intOrNull(b.space_id) : cur.space_id;
  if (spaceId && !(await first(db, 'SELECT id FROM spaces WHERE id = ?', spaceId))) spaceId = null;
  const every = Math.min(Math.max(Number('every_minutes' in b ? b.every_minutes : cur.every_minutes) || 360, 15), 10080);
  return [name, 'role' in b ? optStr(b.role, 160) : cur.role || null,
    oneOf(b.kind, ['ai', 'rules'], cur.kind || 'ai'), 'mission' in b ? optStr(b.mission, 4000) : cur.mission || null,
    spaceId || null, every, oneOf(b.autonomy, ['propose', 'act'], cur.autonomy || 'propose'),
    'enabled' in b ? (b.enabled ? 1 : 0) : cur.enabled ?? 1, colorOr(b.color, cur.color || '#3DDC97'),
    'web' in b ? (b.web && b.web !== '0' ? 1 : 0) : cur.web ?? 0];
}

// ترتيب يدوي: قائمة معرّفات بالترتيب المطلوب، كلها يجب أن تكون موجودة
async function reorder(db, table, ids) {
  const list = Array.isArray(ids) ? [...new Set(ids.map(intOrNull).filter(Boolean))].slice(0, 500) : [];
  if (!list.length) fail(400, 'الترتيب فارغ');
  const found = await all(db, `SELECT id FROM ${table} WHERE id IN (${list.map(() => '?').join(',')})`, ...list);
  if (found.length !== list.length) fail(400, 'عنصر غير موجود في الترتيب');
  await db.batch(list.map((id, i) => db.prepare(`UPDATE ${table} SET sort = ? WHERE id = ?`).bind(i + 1, id)));
}

async function owned(env, db, request, method, seg, who = 'owner') {
  const [res, idRaw, action] = seg;
  const id = intOrNull(idRaw);
  const body = method === 'GET' || method === 'DELETE' ? {} : await readBody(request);
  const need = async (table) => (await first(db, `SELECT * FROM ${table} WHERE id = ?`, id)) || fail(404, 'غير موجود');

  if (res === 'state' && method === 'GET') return state(env, db);

  if (res === 'spaces') {
    if (method === 'POST' && idRaw === 'order') { await reorder(db, 'spaces', body.ids); return json({ ok: true }); }
    if (method === 'POST' && !id) {
      const r = await run(db, 'INSERT INTO spaces (name_ar, name_en, color, visibility) VALUES (?, ?, ?, ?)', ...spaceFields(body));
      return json({ id: r.meta.last_row_id }, 201);
    }
    if (method === 'PUT' && id) {
      const cur = await need('spaces');
      await run(db, 'UPDATE spaces SET name_ar = ?, name_en = ?, color = ?, visibility = ? WHERE id = ?', ...spaceFields(body, cur), id);
      return json({ ok: true });
    }
    if (method === 'DELETE' && id) {
      await need('spaces');
      await run(db, 'UPDATE spaces SET archived = 1 WHERE id = ?', id);
      return json({ ok: true });
    }
  }

  if (res === 'projects') {
    if (method === 'POST' && idRaw === 'order') { await reorder(db, 'projects', body.ids); return json({ ok: true }); }
    // الأرشفة تخفي المشروع من القائمة والمدار والصفحة العامة دون حذف شيء
    if (method === 'POST' && idRaw === 'archive-done') {
      const r = await run(db, "UPDATE projects SET archived = 1 WHERE archived = 0 AND status IN ('done','cancelled')");
      if (r.meta.changes) await log(db, who, 'project.archive', String(r.meta.changes));
      return json({ archived: r.meta.changes });
    }
    if (method === 'POST' && id && action === 'archive') {
      const cur = await need('projects');
      const on = body.archived === undefined ? 1 : (body.archived && body.archived !== '0' ? 1 : 0);
      await run(db, "UPDATE projects SET archived = ?, updated_at = datetime('now') WHERE id = ?", on, id);
      await log(db, who, on ? 'project.archive' : 'project.restore', cur.title, `project:${id}`);
      return json({ ok: true });
    }
    if (method === 'POST' && !id) {
      const f = await projectFields(db, body);
      const r = await run(db,
        'INSERT INTO projects (space_id, title, summary, status, visibility, due, url) VALUES (?, ?, ?, ?, ?, ?, ?)', ...f);
      await log(db, who, 'project.create', f[1], `project:${r.meta.last_row_id}`);
      return json({ id: r.meta.last_row_id }, 201);
    }
    if (method === 'PUT' && id) {
      const f = await projectFields(db, body, await need('projects'));
      await run(db,
        `UPDATE projects SET space_id = ?, title = ?, summary = ?, status = ?, visibility = ?, due = ?, url = ?,
           updated_at = datetime('now') WHERE id = ?`, ...f, id);
      return json({ ok: true });
    }
    if (method === 'DELETE' && id) {
      const cur = await need('projects');
      await db.batch([
        db.prepare('UPDATE tasks SET project_id = NULL WHERE project_id = ?').bind(id),
        db.prepare('DELETE FROM notes WHERE project_id = ?').bind(id),
        db.prepare('DELETE FROM projects WHERE id = ?').bind(id),
      ]);
      await log(db, 'owner', 'project.delete', cur.title);
      return json({ ok: true });
    }
  }

  // لوحة الأداء: للمالك وحده (لا تصلها مفاتيح API)
  if (res === 'stats' && method === 'GET' && !idRaw) return json(await stats(db));
  if (res === 'week' && method === 'GET' && !idRaw) return json(await week(db));

  // دفتر المشروع: ملاحظات سريعة للمالك وحده، والوكلاء يقرؤونها بأداة list_notes
  if (res === 'notes') {
    const noteBody = (v) => str(v, 4000) || fail(400, 'الملاحظة فارغة');
    if (method === 'GET' && !id) {
      const pid = intOrNull(new URL(request.url).searchParams.get('project_id'));
      if (!pid) fail(400, 'حدّد المشروع');
      return json({ notes: await all(db, 'SELECT * FROM notes WHERE project_id = ? ORDER BY pinned DESC, updated_at DESC, id DESC LIMIT 200', pid) });
    }
    if (method === 'POST' && !id) {
      const pid = intOrNull(body.project_id);
      const p = pid && await first(db, 'SELECT id, title FROM projects WHERE id = ?', pid);
      if (!p) fail(400, 'المشروع غير موجود');
      const n = await first(db, 'SELECT COUNT(*) AS c FROM notes WHERE project_id = ?', pid);
      if (n.c >= 500) fail(400, 'بلغ دفتر المشروع حده (500 ملاحظة)');
      const r = await run(db, 'INSERT INTO notes (project_id, body, pinned) VALUES (?, ?, ?)', pid, noteBody(body.body), body.pinned && body.pinned !== '0' ? 1 : 0);
      await log(db, who, 'note.create', p.title, `project:${pid}`);
      return json({ id: r.meta.last_row_id }, 201);
    }
    if (method === 'PUT' && id) {
      const cur = await need('notes');
      await run(db, "UPDATE notes SET body = ?, pinned = ?, updated_at = datetime('now') WHERE id = ?",
        'body' in body ? noteBody(body.body) : cur.body, 'pinned' in body ? (body.pinned && body.pinned !== '0' ? 1 : 0) : cur.pinned, id);
      return json({ ok: true });
    }
    if (method === 'DELETE' && id) {
      await need('notes');
      await run(db, 'DELETE FROM notes WHERE id = ?', id);
      return json({ ok: true });
    }
  }

  if (res === 'tasks') {
    if (method === 'GET' && !id) {
      const rows = await all(db,
        "SELECT * FROM tasks WHERE status IN ('done','cancelled') ORDER BY updated_at DESC LIMIT 300");
      return json({ tasks: rows });
    }
    if (method === 'POST' && !id) return json({ id: await createTask(db, body, who, who) }, 201);
    if (method === 'PUT' && id) return json({ task: await updateTask(db, id, body, who) });
    if (method === 'DELETE' && id) {
      const cur = await need('tasks');
      await run(db, 'DELETE FROM tasks WHERE id = ?', id);
      await log(db, 'owner', 'task.delete', cur.title);
      return json({ ok: true });
    }
  }

  if (res === 'agents') {
    if (method === 'POST' && !id) {
      const r = await run(db,
        `INSERT INTO agents (name, role, kind, mission, space_id, every_minutes, autonomy, enabled, color, web)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, ...(await agentFields(db, body)));
      return json({ id: r.meta.last_row_id }, 201);
    }
    if (method === 'POST' && id && action === 'run') {
      return json(await runAgent(env, db, await need('agents'), 'manual'));
    }
    if (method === 'GET' && id && action === 'runs') {
      return json({ runs: await all(db, 'SELECT * FROM runs WHERE agent_id = ? ORDER BY id DESC LIMIT 30', id) });
    }
    if (method === 'PUT' && id) {
      await run(db,
        `UPDATE agents SET name = ?, role = ?, kind = ?, mission = ?, space_id = ?, every_minutes = ?, autonomy = ?,
           enabled = ?, color = ?, web = ? WHERE id = ?`, ...(await agentFields(db, body, await need('agents'))), id);
      return json({ ok: true });
    }
    if (method === 'DELETE' && id) {
      const cur = await need('agents');
      await db.batch([
        db.prepare('UPDATE tasks SET agent_id = NULL WHERE agent_id = ?').bind(id),
        db.prepare('DELETE FROM proposals WHERE agent_id = ?').bind(id),
        db.prepare('UPDATE reports SET agent_id = NULL, run_id = NULL WHERE agent_id = ?').bind(id),
        db.prepare('DELETE FROM runs WHERE agent_id = ?').bind(id),
        db.prepare('DELETE FROM agents WHERE id = ?').bind(id),
      ]);
      await log(db, 'owner', 'agent.delete', cur.name);
      return json({ ok: true });
    }
  }

  if (res === 'proposals' && method === 'POST' && id && (action === 'approve' || action === 'reject')) {
    const p = await need('proposals');
    if (p.status !== 'pending') fail(409, 'حُسم هذا المقترح من قبل');
    let result = {};
    if (action === 'approve') {
      result = await applyAny(env, db, p.kind, JSON.parse(p.payload), 'owner', `agent:${p.agent_id}`);
    }
    await run(db, "UPDATE proposals SET status = ?, decided_at = datetime('now') WHERE id = ?",
      action === 'approve' ? 'approved' : 'rejected', id);
    return json({ ok: true, ...result });
  }

  if (res === 'links') {
    if (method === 'POST' && !id) {
      const name = str(body.name, 80); const url = httpUrlOrNull(body.url);
      if (!name || !url) fail(400, 'الاسم ورابط صحيح مطلوبان');
      const r = await run(db, 'INSERT INTO links (name, url, note, space_id) VALUES (?, ?, ?, ?)',
        name, url, optStr(body.note, 300), intOrNull(body.space_id));
      return json({ id: r.meta.last_row_id }, 201);
    }
    if (method === 'DELETE' && id) { await run(db, 'DELETE FROM links WHERE id = ?', id); return json({ ok: true }); }
  }

  if (res === 'hooks') {
    if (method === 'POST' && !id) {
      const name = str(body.name, 80);
      if (!name) fail(400, 'اسم المصدر مطلوب');
      const token = randomToken(24);
      const r = await run(db, 'INSERT INTO hooks (name, token_hash, space_id) VALUES (?, ?, ?)',
        name, await sha256(token), intOrNull(body.space_id));
      // المفتاح يُعرض مرة واحدة ولا يُخزَّن نصاً
      return json({ id: r.meta.last_row_id, token, url: `${new URL(request.url).origin}/api/hook/${token}` }, 201);
    }
    if (method === 'DELETE' && id) { await run(db, 'DELETE FROM hooks WHERE id = ?', id); return json({ ok: true }); }
  }

  if (res === 'reports' && id) {
    if (method === 'GET') return json({ report: await need('reports') });
    if (method === 'DELETE') { await run(db, 'DELETE FROM reports WHERE id = ?', id); return json({ ok: true }); }
  }

  // اطلب من المساعد مباشرة: وكيل مخفي بصلاحية التنفيذ يعمل مرة واحدة على طلبك
  if (res === 'ask' && method === 'POST') {
    const text = str(body.text, 2000);
    if (!text) fail(400, 'اكتب طلبك');
    if (!(await claudeKey(env, db))) fail(503, 'لم يُضبط مفتاح Claude بعد. أضفه من «المزيد» ← مفاتيح الذكاء');
    let helper = await first(db, 'SELECT * FROM agents WHERE hidden = 1 LIMIT 1');
    if (!helper) {
      await run(db,
        `INSERT INTO agents (name, role, kind, autonomy, enabled, hidden, color)
         VALUES ('المساعد', 'ينفّذ ما تطلبه مباشرة', 'ai', 'act', 0, 1, '#ECE8DF')`);
      helper = await first(db, 'SELECT * FROM agents WHERE hidden = 1 LIMIT 1');
    }
    return json(await runAgent(env, db, { ...helper, web: body.web ? 1 : 0 }, 'ask', null, text));
  }

  if (res === 'outhooks') {
    if (method === 'POST' && !id) {
      const name = str(body.name, 80); const url = publicHttpsUrl(body.url);
      if (!name || !url) fail(400, 'الاسم ورابط https عام مطلوبان');
      const events = str(body.events, 200).split(',').map((e) => e.trim())
        .filter((e) => /^(\*|[a-z]+\.(\*|[a-z_]+))$/.test(e)).join(',') || '*';
      const secret = randomToken(24);
      const r = await run(db, 'INSERT INTO out_hooks (name, url, secret, events) VALUES (?, ?, ?, ?)', name, url, secret, events);
      // سر التوقيع يُعرض مرة واحدة
      return json({ id: r.meta.last_row_id, secret }, 201);
    }
    if (method === 'PUT' && id) {
      await need('out_hooks');
      await run(db, 'UPDATE out_hooks SET enabled = ?, fails = 0 WHERE id = ?', body.enabled ? 1 : 0, id);
      return json({ ok: true });
    }
    if (method === 'DELETE' && id) { await run(db, 'DELETE FROM out_hooks WHERE id = ?', id); return json({ ok: true }); }
  }

  if (res === 'tokens') {
    if (method === 'POST' && !id) {
      const name = str(body.name, 80);
      if (!name) fail(400, 'اسم المفتاح مطلوب');
      const token = `ex_${randomToken(24)}`;
      const r = await run(db, 'INSERT INTO api_tokens (name, token_hash, scope) VALUES (?, ?, ?)',
        name, await sha256(token), oneOf(body.scope, ['read', 'write'], 'read'));
      return json({ id: r.meta.last_row_id, token }, 201);
    }
    if (method === 'DELETE' && id) { await run(db, 'DELETE FROM api_tokens WHERE id = ?', id); return json({ ok: true }); }
  }

  if (res === 'export' && method === 'GET') {
    const out = { exported_at: new Date().toISOString() };
    for (const table of ['spaces', 'projects', 'tasks', 'agents', 'runs', 'proposals', 'reports', 'feed', 'links', 'notes']) {
      out[table] = await all(db, `SELECT * FROM ${table}`);
    }
    return json(out, 200, { 'content-disposition': `attachment; filename="eyax-os-${new Date().toISOString().slice(0, 10)}.json"` });
  }

  // منصات التواصل: الحسابات، الربط، النشر والجدولة
  if (res === 'social') {
    if (method === 'GET' && idRaw === 'overview') {
      return json({ platforms: social.PLATFORMS, accounts: await social.accounts(env, db), posts: await social.listPosts(db) });
    }
    if (method === 'GET' && idRaw === 'connect') {
      const platform = new URL(request.url).searchParams.get('platform');
      return json({ url: await social.connectUrl(env, db, platform, `${new URL(request.url).origin}/app/?g=${encodeURIComponent('رُبط الحساب')}#social`) });
    }
    if (method === 'POST' && idRaw === 'posts' && !action) return json(await social.publish(env, db, body, who), 201);
    if (method === 'POST' && idRaw === 'posts' && seg[2] && seg[3] === 'refresh') return json({ post: await social.refreshPost(env, db, intOrNull(seg[2])) });
    if (method === 'POST' && idRaw === 'posts' && seg[2] && seg[3] === 'cancel') { await social.cancelPost(env, db, intOrNull(seg[2])); return json({ ok: true }); }
    if (method === 'DELETE' && idRaw === 'accounts' && seg[2]) {
      await social.disconnect(env, db, str(seg[2], 80));
      await log(db, who, 'social.disconnect', str(seg[2], 80));
      return json({ ok: true });
    }
  }

  // الأنظمة المربوطة: قراءة حية من كل نظام، وإعادة نشر مواقع Cloudflare
  if (res === 'systems') {
    if (method === 'GET' && idRaw === 'cloudflare') return json(await cfOverview(env, db));
    if (method === 'GET' && idRaw === 'hub') return json(await hubOverview(env, db));
    if (method === 'POST' && idRaw === 'cloudflare' && action === 'deploy') {
      const r = await cfDeploy(env, db, body.project);
      await log(db, who, 'cloudflare.deploy', str(body.project, 60), `cf:${r.id}`);
      return json(r, 201);
    }
  }

  if (res === 'google') {
    // بدء الربط: تحويل إلى صفحة موافقة Google
    if (method === 'GET' && idRaw === 'connect') {
      const cfg = await clientConfig(env, db, request);
      const u = new URL(request.url);
      const state = await makeState(env, request, { label: str(u.searchParams.get('label'), 60), space_id: intOrNull(u.searchParams.get('space')) });
      return new Response(null, { status: 302, headers: { location: authUrl(cfg, state), 'cache-control': 'no-store' } });
    }
    if (method === 'GET' && idRaw === 'callback') {
      const u = new URL(request.url);
      const back = (msg) => new Response(null, { status: 302, headers: { location: `/app/?g=${encodeURIComponent(msg)}#more`, 'cache-control': 'no-store' } });
      if (u.searchParams.get('error')) return back('أُلغي الربط');
      const meta = await readState(env, request, u.searchParams.get('state'));
      if (!meta) return back('انتهت صلاحية طلب الربط. أعد المحاولة');
      try {
        const email = await connect(env, db, await clientConfig(env, db, request), u.searchParams.get('code'), meta);
        await log(db, 'owner', 'google.connect', email);
        return back(`رُبط ${email}`);
      } catch (e) { return back(e.message || 'تعذّر الربط'); }
    }
    // موجز اليوم: مواعيد يومين وبريد غير مقروء من كل الحسابات
    if (method === 'GET' && idRaw === 'today') {
      const events = []; const mail = []; const errors = [];
      for (const acc of await accountsFor(db)) {
        try { events.push(...await listEvents(env, db, acc, 2)); mail.push(...await listInbox(env, db, acc, 6)); }
        catch (e) { errors.push({ account: acc.email, error: e.message }); }
      }
      events.sort((a, b) => String(a.start).localeCompare(String(b.start)));
      mail.sort((a, b) => b.at - a.at);
      return json({ events, mail, errors });
    }
    if (method === 'POST' && idRaw === 'event') {
      const acc = await accountById(db, body.account_id);
      const r = await createEvent(env, db, acc, body);
      await log(db, who, 'google.event', `${str(body.summary, 200)} · ${acc.label || acc.email}`, `gcal:${r.event_id}`);
      return json(r, 201);
    }
    if (method === 'PUT' && id) {
      await accountById(db, id);
      await run(db, 'UPDATE google_accounts SET label = ?, space_id = ? WHERE id = ?', optStr(body.label, 60), intOrNull(body.space_id), id);
      return json({ ok: true });
    }
    if (method === 'DELETE' && id) {
      const acc = await accountById(db, id);
      await revoke(env, acc);
      await run(db, 'DELETE FROM google_accounts WHERE id = ?', id);
      await log(db, 'owner', 'google.disconnect', acc.email);
      return json({ ok: true });
    }
  }

  // خزنة مفاتيح المزوّدين: كتابة فقط. القيمة لا تعود إلى الواجهة أبداً
  if (res === 'vault') {
    const names = [...ai.PROVIDER_IDS, 'google_client_id', 'google_client_secret', 'cloudflare_token', 'nubl_hub_key', 'zernio_key'];
    if (method === 'POST' && !idRaw) {
      if (!env.ENC_KEY) fail(503, 'مفتاح التشفير غير مضبوط في الخادم');
      const name = oneOf(body.name, names, null);
      const value = typeof body.value === 'string' ? body.value.trim() : '';
      if (!name) fail(400, 'مزوّد غير معروف');
      if (value.length < 20 || value.length > 400 || /\s/.test(value)) fail(400, 'المفتاح لا يبدو صحيحاً');
      await run(db,
        `INSERT INTO vault (name, sealed, hint) VALUES (?, ?, ?)
         ON CONFLICT(name) DO UPDATE SET sealed = excluded.sealed, hint = excluded.hint, updated_at = datetime('now')`,
        name, await seal(env.ENC_KEY, value), `…${value.slice(-4)}`);
      await log(db, 'owner', 'system.vault', `حُفظ مفتاح ${name}`);
      return json({ ok: true });
    }
    if (method === 'DELETE' && names.includes(idRaw)) {
      await run(db, 'DELETE FROM vault WHERE name = ?', idRaw);
      return json({ ok: true });
    }
  }

  if (res === '2fa' && method === 'POST') {
    if (!env.ENC_KEY) fail(503, 'مفتاح التشفير غير مضبوط في الخادم');
    const owner = await first(db, 'SELECT name, pass_hash, pass_salt, totp_on, totp_secret, totp_step FROM owner WHERE id = 1');
    const passOk = async () => safeEqual(
      await hashPassword(typeof body.password === 'string' ? body.password : '', owner.pass_salt), owner.pass_hash);
    if (idRaw === 'start') {
      if (owner.totp_on) fail(409, 'التحقق بخطوتين مفعّل من قبل');
      if (!(await passOk())) fail(403, 'كلمة المرور غير صحيحة');
      const secret = newSecret();
      await run(db, 'UPDATE owner SET totp_secret = ?, totp_step = 0 WHERE id = 1', await seal(env.ENC_KEY, secret));
      return json({ secret, uri: `otpauth://totp/EYAX:${encodeURIComponent(owner.name)}?secret=${secret}&issuer=EYAX` });
    }
    if (idRaw === 'enable') {
      if (owner.totp_on) fail(409, 'التحقق بخطوتين مفعّل من قبل');
      if (!owner.totp_secret) fail(400, 'ابدأ الإعداد أولاً');
      const step = await verifyTotp(await unseal(env.ENC_KEY, owner.totp_secret), body.code, 0);
      if (!step) fail(400, 'الرمز غير صحيح. تأكد من ساعة جوالك وأعد المحاولة');
      const codes = Array.from({ length: 8 }, () => randomToken(5));
      const keep = await sha256(cookie(request, 'ex_s') || '');
      await db.batch([
        db.prepare('UPDATE owner SET totp_on = 1, totp_step = ? WHERE id = 1').bind(step),
        db.prepare('DELETE FROM recovery_codes'),
        ...await Promise.all(codes.map(async (c) => db.prepare('INSERT INTO recovery_codes (code_hash) VALUES (?)').bind(await sha256(`rc:${c}`)))),
        db.prepare('DELETE FROM sessions WHERE token_hash != ?').bind(keep),
      ]);
      await log(db, 'owner', 'system.2fa', 'فُعّل التحقق بخطوتين');
      // رموز الاسترداد تُعرض مرة واحدة
      return json({ ok: true, recovery: codes });
    }
    if (idRaw === 'disable') {
      if (!owner.totp_on) fail(409, 'التحقق بخطوتين غير مفعّل');
      if (!(await passOk()) || !(await secondFactor(env, db, owner, body.code))) fail(403, 'كلمة المرور أو الرمز غير صحيح');
      await db.batch([
        db.prepare('UPDATE owner SET totp_on = 0, totp_secret = NULL, totp_step = 0 WHERE id = 1'),
        db.prepare('DELETE FROM recovery_codes'),
      ]);
      await log(db, 'owner', 'system.2fa', 'أُوقف التحقق بخطوتين');
      return json({ ok: true });
    }
  }

  if (res === 'password' && method === 'POST') {
    const owner = await first(db, 'SELECT pass_hash, pass_salt FROM owner WHERE id = 1');
    const cur = await hashPassword(typeof body.current === 'string' ? body.current : '', owner.pass_salt);
    if (!safeEqual(cur, owner.pass_hash)) fail(403, 'كلمة المرور الحالية غير صحيحة');
    if (typeof body.next !== 'string' || body.next.length < 10) fail(400, 'كلمة المرور عشرة أحرف على الأقل');
    const salt = randomToken(16);
    const keep = await sha256(cookie(request, 'ex_s') || '');
    await db.batch([
      db.prepare('UPDATE owner SET pass_hash = ?, pass_salt = ? WHERE id = 1').bind(await hashPassword(body.next, salt), salt),
      db.prepare('DELETE FROM sessions WHERE token_hash != ?').bind(keep),
    ]);
    return json({ ok: true });
  }

  if (res === 'logout' && method === 'POST') {
    await run(db, 'DELETE FROM sessions WHERE token_hash = ?', await sha256(cookie(request, 'ex_s') || ''));
    return json({ ok: true }, 200, { 'set-cookie': 'ex_s=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });
  }

  // «حياتي»: الصحة والعائلة والتقويم وجهات الاتصال والمتابعون
  if (res === 'life' && life.KIND_IDS.includes(idRaw)) {
    const rid = intOrNull(action);
    if (method === 'GET' && !action) return json({ records: await life.listRecords(db, idRaw) });
    if (method === 'POST' && !action) return json({ id: await life.saveRecord(db, idRaw, body) });
    if (method === 'PUT' && rid) return json({ id: await life.saveRecord(db, idRaw, body, rid) });
    if (method === 'DELETE' && rid) { await life.deleteRecord(db, idRaw, rid); return json({ ok: true }); }
  }
  if (res === 'sites') {
    if (method === 'GET' && !idRaw) return json({ sites: await life.listSites(db) });
    if (method === 'POST' && idRaw === 'check') return json({ sites: await life.checkSites(db) });
    if (method === 'POST' && !idRaw) { await life.addSite(db, body); return json({ ok: true }); }
    if (method === 'DELETE' && id) { await life.removeSite(db, id); return json({ ok: true }); }
  }

  // مركز الذكاء: محادثات المزوّدين ومقارنتهم وتحويل الردود إلى عمل
  if (res === 'ai') {
    const [, sub, a, b] = seg;
    if (sub === 'providers' && method === 'GET' && !a) return json({ providers: await ai.listProviders(env, db), usage: await ai.usage(db) });
    if (sub === 'providers' && a && method === 'GET' && b === 'models') return json({ models: await ai.listModels(env, db, a) });
    if (sub === 'providers' && a && method === 'PUT' && !b) { await ai.setModel(db, a, body.model); return json({ ok: true }); }
    if (sub === 'chats' && !a && method === 'GET') return json({ chats: await ai.listChats(db) });
    if (sub === 'chats' && !a && method === 'POST') {
      const chatId = await ai.createChat(db, body);
      let replies = [];
      if (typeof body.text === 'string' && body.text.trim()) replies = await ai.send(env, db, await ai.chatById(db, chatId), body);
      return json({ id: chatId, replies });
    }
    const chatId = intOrNull(a);
    if (sub === 'chats' && chatId) {
      const chat = await ai.chatById(db, chatId);
      if (method === 'GET' && !b) return json({ chat, messages: await ai.chatMessages(db, chatId) });
      if (method === 'POST' && b === 'send') return json({ replies: await ai.send(env, db, chat, body) });
      if (method === 'PUT' && !b) {
        await run(db, 'UPDATE ai_chats SET title = ? WHERE id = ?', str(body.title, 120) || chat.title, chatId);
        return json({ ok: true });
      }
      // أرشفة لا حذف: المحادثة تختفي من القائمة وتبقى في القاعدة
      if (method === 'DELETE' && !b) { await run(db, 'UPDATE ai_chats SET archived = 1 WHERE id = ?', chatId); return json({ ok: true }); }
    }
    // إلحاق رد بملاحظات مهمة
    const msgId = intOrNull(a);
    if (sub === 'messages' && msgId && b === 'to-task' && method === 'POST') {
      const msg = await first(db, "SELECT m.content, m.provider FROM ai_messages m WHERE m.id = ? AND m.role = 'assistant' AND m.error = 0", msgId);
      if (!msg) fail(404, 'غير موجود');
      const taskId = intOrNull(body.task_id);
      const task = taskId && await first(db, 'SELECT id, title, notes FROM tasks WHERE id = ?', taskId);
      if (!task) fail(404, 'غير موجود');
      const label = ai.PROVIDERS.find((p) => p.id === msg.provider)?.label || msg.provider;
      const notes = `${task.notes ? `${task.notes}\n\n` : ''}— ${label}:\n${msg.content}`.slice(0, 20000);
      await run(db, "UPDATE tasks SET notes = ?, updated_at = datetime('now') WHERE id = ?", notes, taskId);
      await log(db, 'owner', 'ai.to_task', `رد ${label} أُضيف إلى «${task.title}»`, `task:${taskId}`);
      return json({ ok: true });
    }
  }

  fail(404, 'مسار غير معروف');
}

// ما يُسمح به لمفتاح API: القراءة، وبصلاحية الكتابة إضافة وتعديل المهام والمشاريع فقط.
// لا حذف ولا وكلاء ولا مفاتيح ولا إعدادات عبر المفتاح.
function tokenAllowed(scope, method, seg) {
  const [res, id, action] = seg;
  if (action) return false;
  if (method === 'GET') return (res === 'state' && !id) || (res === 'tasks' && !id) || (res === 'reports' && Boolean(id));
  if (scope !== 'write') return false;
  if (res === 'tasks' || res === 'projects') return (method === 'POST' && !id) || (method === 'PUT' && Boolean(id));
  // الهاتف والساعة يرسلان القياسات بمفتاح كتابة: سجل الصحة وأعداد المتابعين فقط
  if (res === 'life' && (id === 'health' || id === 'followers')) return method === 'POST';
  return false;
}

async function bearer(db, request) {
  const m = /^Bearer (ex_[0-9a-f]{48})$/.exec(request.headers.get('authorization') || '');
  if (!m) return null;
  const row = await db.prepare('SELECT id, scope FROM api_tokens WHERE token_hash = ?').bind(await sha256(m[1])).first();
  if (row) await db.prepare("UPDATE api_tokens SET last_used_at = datetime('now') WHERE id = ?").bind(row.id).run();
  return row;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const db = env.DB;
  const seg = Array.isArray(params.path) ? params.path : [params.path].filter(Boolean);
  const method = request.method;
  try {
    if (!db) fail(503, 'قاعدة البيانات غير مربوطة');
    const hasBearer = (request.headers.get('authorization') || '').startsWith('Bearer ');
    if (method !== 'GET' && !hasBearer && !sameOrigin(request) && seg[0] !== 'hook' && seg[0] !== 'cron') fail(403, 'مصدر الطلب مرفوض');
    const after = (res) => { if (method !== 'GET') context.waitUntil(dispatch(db).catch(() => {})); return res; };

    if (seg[0] === 'public' && method === 'GET') {
      return json(await publicData(db), 200, { 'cache-control': 'public, max-age=60' });
    }
    if (seg[0] === 'status' && method === 'GET') {
      const owner = await db.prepare('SELECT id FROM owner WHERE id = 1').first();
      return json({ setup: Boolean(owner), authed: Boolean(await sessionOwner(db, request)) });
    }
    if (seg[0] === 'setup' && method === 'POST') return await setup(env, db, request);
    if (seg[0] === 'login' && method === 'POST') return await login(env, db, request);
    if (seg[0] === 'hook' && method === 'POST') return after(await hookIn(db, request, seg[1]));
    if (seg[0] === 'cron' && seg[1] === 'tick' && method === 'POST') {
      const given = request.headers.get('x-cron-key') || '';
      if (!env.CRON_KEY || !safeEqual(await sha256(given), await sha256(env.CRON_KEY))) fail(403, 'مفتاح الجدولة مرفوض');
      const ran = await tick(env, db);
      return json({ ran, hooks_sent: await dispatch(db).catch(() => 0) });
    }

    if (hasBearer) {
      const token = await bearer(db, request);
      if (!token) fail(401, 'مفتاح API غير صحيح');
      if (!tokenAllowed(token.scope, method, seg)) fail(403, 'هذا المفتاح لا يملك صلاحية هذا الإجراء');
      return after(await owned(env, db, request, method, seg, `api:${token.id}`));
    }
    if (!(await sessionOwner(db, request))) fail(401, 'سجّل الدخول أولاً');
    return after(await owned(env, db, request, method, seg));
  } catch (e) {
    const en = wantsEnglish(request);
    if (e instanceof HttpError) return json({ error: tr(e.message, en), ...(e.extra || {}) }, e.status);
    console.error(e);
    return json({ error: tr('خطأ داخلي في الخادم', en) }, 500);
  }
}
