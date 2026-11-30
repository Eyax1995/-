// منطق المهام والمشاريع: مسار واحد يمر به المالك والوكلاء والأنظمة الخارجية
import { str, optStr, oneOf, intOrNull, dateOrNull, fail, log, today } from './core.js';

export const TASK_STATUS = ['inbox', 'next', 'doing', 'waiting', 'done', 'cancelled'];
export const OPEN_STATUS = ['inbox', 'next', 'doing', 'waiting'];
export const REPEAT = ['daily', 'weekdays', 'weekly', 'monthly'];

// الموعد التالي لمهمة متكررة، محسوباً من موعدها (أو من اليوم إن تأخرت أو كانت بلا موعد)
export function nextDue(due, repeat, now = today()) {
  const base = due && due > now ? due : now;
  const d = new Date(`${base}T00:00:00Z`);
  if (repeat === 'daily') d.setUTCDate(d.getUTCDate() + 1);
  else if (repeat === 'weekly') d.setUTCDate(d.getUTCDate() + 7);
  else if (repeat === 'monthly') {
    const day = d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1);
    d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  } else if (repeat === 'weekdays') {
    // أيام العمل في السعودية: الأحد إلى الخميس
    do { d.setUTCDate(d.getUTCDate() + 1); } while ([5, 6].includes(d.getUTCDay()));
  }
  return d.toISOString().slice(0, 10);
}

// خطوات المهمة: حتى 30 خطوة، نص كل خطوة حتى 200 حرف. تُحفظ JSON أو NULL إن كانت فارغة
export function cleanChecklist(v) {
  let list = v;
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch { list = []; } }
  if (!Array.isArray(list)) return null;
  const items = list.map((x) => ({ t: str(typeof x === 'string' ? x : x?.t, 200), d: x?.d ? 1 : 0 })).filter((x) => x.t).slice(0, 30);
  return items.length ? JSON.stringify(items) : null;
}

async function exists(db, table, id) {
  if (!id) return null;
  const row = await db.prepare(`SELECT id FROM ${table} WHERE id = ?`).bind(id).first();
  return row ? id : null;
}

export async function createTask(db, input, actor, source = 'owner') {
  const title = str(input.title, 300);
  if (!title) fail(400, 'عنوان المهمة مطلوب');
  let projectId = await exists(db, 'projects', intOrNull(input.project_id));
  let spaceId = await exists(db, 'spaces', intOrNull(input.space_id));
  if (projectId && !spaceId) {
    const p = await db.prepare('SELECT space_id FROM projects WHERE id = ?').bind(projectId).first();
    spaceId = p.space_id;
  }
  const status = oneOf(input.status, TASK_STATUS, 'inbox');
  const priority = [1, 2, 3, 4].includes(Number(input.priority)) ? Number(input.priority) : 2;
  const res = await db.prepare(
    `INSERT INTO tasks (space_id, project_id, title, notes, status, priority, due, agent_id, source, repeat, done_at, checklist)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(spaceId, projectId, title, optStr(input.notes), status, priority, dateOrNull(input.due),
      await exists(db, 'agents', intOrNull(input.agent_id)), source, oneOf(input.repeat, REPEAT, null),
      status === 'done' ? new Date().toISOString() : null, cleanChecklist(input.checklist)).run();
  const id = res.meta.last_row_id;
  await log(db, actor, 'task.create', title, `task:${id}`);
  return id;
}

export async function updateTask(db, id, patch, actor) {
  const cur = await db.prepare('SELECT * FROM tasks WHERE id = ?').bind(id).first();
  if (!cur) fail(404, 'المهمة غير موجودة');
  const next = { ...cur };
  if ('title' in patch) { next.title = str(patch.title, 300); if (!next.title) fail(400, 'عنوان المهمة مطلوب'); }
  if ('notes' in patch) next.notes = optStr(patch.notes);
  if ('notes_append' in patch && str(patch.notes_append, 1000)) {
    next.notes = [cur.notes, str(patch.notes_append, 1000)].filter(Boolean).join('\n').slice(0, 4000);
  }
  if ('status' in patch) next.status = oneOf(patch.status, TASK_STATUS, cur.status);
  if ('priority' in patch && [1, 2, 3, 4].includes(Number(patch.priority))) next.priority = Number(patch.priority);
  if ('due' in patch) next.due = dateOrNull(patch.due);
  if ('project_id' in patch) next.project_id = await exists(db, 'projects', intOrNull(patch.project_id));
  if ('space_id' in patch) next.space_id = await exists(db, 'spaces', intOrNull(patch.space_id));
  if ('agent_id' in patch) next.agent_id = await exists(db, 'agents', intOrNull(patch.agent_id));
  if ('repeat' in patch) next.repeat = oneOf(patch.repeat, REPEAT, null);
  if ('checklist' in patch) next.checklist = cleanChecklist(patch.checklist);
  if (next.status === 'done' && cur.status !== 'done') next.done_at = new Date().toISOString();
  if (next.status !== 'done') next.done_at = null;

  await db.prepare(
    `UPDATE tasks SET title = ?, notes = ?, status = ?, priority = ?, due = ?, project_id = ?, space_id = ?,
       agent_id = ?, repeat = ?, done_at = ?, checklist = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(next.title, next.notes, next.status, next.priority, next.due, next.project_id, next.space_id,
      next.agent_id, next.repeat, next.done_at, next.checklist ?? null, id).run();
  // مهمة متكررة أُنجزت: تنتقل صفة التكرار إلى نسخة جديدة بالموعد التالي
  if (next.status === 'done' && cur.status !== 'done' && next.repeat) {
    await db.batch([
      db.prepare('UPDATE tasks SET repeat = NULL WHERE id = ?').bind(id),
      db.prepare(
        `INSERT INTO tasks (space_id, project_id, title, notes, status, priority, due, agent_id, source, repeat, checklist)
         VALUES (?, ?, ?, ?, 'next', ?, ?, ?, 'repeat', ?, ?)`)
        .bind(next.space_id, next.project_id, next.title, next.notes, next.priority,
          nextDue(cur.due, next.repeat), next.agent_id, next.repeat,
          // النسخة التالية تبدأ بخطوات غير مشطوبة
          cleanChecklist(JSON.parse(next.checklist || '[]').map((x) => ({ t: x.t, d: 0 })))),
    ]);
  }
  if (next.status !== cur.status) {
    await log(db, actor, `task.${next.status}`, next.title, `task:${id}`);
  } else {
    await log(db, actor, 'task.update', next.title, `task:${id}`);
  }
  return next;
}

// تنفيذ مقترح وكيل بعد موافقة المالك (أو مباشرة لوكيل بصلاحية التنفيذ)
export async function applyProposal(db, kind, payload, actor, source) {
  if (kind === 'create_task') return { task_id: await createTask(db, payload, actor, source) };
  if (kind === 'update_task') {
    const id = intOrNull(payload.task_id);
    if (!id) fail(400, 'المقترح بلا مهمة');
    await updateTask(db, id, payload, actor);
    return { task_id: id };
  }
  fail(400, 'نوع مقترح غير معروف');
}
