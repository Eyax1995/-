// لوحة الأداء: أرقام محسوبة من المهام فقط، بلا جداول جديدة
const DAY = 86400000;
const ms = (v) => { if (!v) return NaN; const s = String(v); return Date.parse(/[TZ]/.test(s) ? s : `${s.replace(' ', 'T')}Z`); };
const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const median = (list) => {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b); const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const round1 = (v) => (v === null ? null : Math.round(v * 10) / 10);
// اليوم بتوقيت الرياض YYYY-MM-DD
const riyadhDay = (t) => new Date(t + 3 * 3600000).toISOString().slice(0, 10);

export async function stats(db, now = Date.now(), weeks = 8) {
  const since = new Date(now - weeks * 7 * DAY).toISOString().slice(0, 19).replace('T', ' ');
  const [{ results: recent }, { results: open }, { results: spaces }] = await Promise.all([
    db.prepare(`SELECT id, space_id, status, created_at, done_at, updated_at FROM tasks
                 WHERE created_at >= ? OR (status = 'done' AND COALESCE(done_at, updated_at) >= ?)`).bind(since, since).all(),
    db.prepare("SELECT id, space_id, created_at, due FROM tasks WHERE status IN ('inbox','next','doing','waiting')").all(),
    db.prepare('SELECT id, name_ar, name_en, color FROM spaces WHERE archived = 0 ORDER BY sort, id').all(),
  ]);
  // أسابيع متتالية تنتهي باليوم: الأخير = آخر 7 أيام
  const todayEnd = ms(`${riyadhDay(now)}T00:00:00Z`) - 3 * 3600000 + DAY;
  const bucket = (t) => { const i = weeks - 1 - Math.floor((todayEnd - t) / (7 * DAY)); return i >= 0 && i < weeks ? i : -1; };
  const week = Array.from({ length: weeks }, (_, i) => ({ start: riyadhDay(todayEnd - (weeks - i) * 7 * DAY), done: 0, created: 0 }));
  const cycle = [];
  const doneBySpace = new Map();
  for (const t of recent) {
    const c = ms(t.created_at);
    const ci = bucket(c); if (ci >= 0) week[ci].created++;
    if (t.status !== 'done') continue;
    const d = ms(t.done_at || t.updated_at);
    const di = bucket(d); if (di >= 0) week[di].done++;
    if (now - d <= 30 * DAY) {
      if (d >= c) cycle.push((d - c) / DAY);
      doneBySpace.set(t.space_id || 0, (doneBySpace.get(t.space_id || 0) || 0) + 1);
    }
  }
  const ages = open.map((t) => (now - ms(t.created_at)) / DAY).filter((v) => v >= 0);
  const today = riyadhDay(now);
  const openBySpace = new Map();
  for (const t of open) openBySpace.set(t.space_id || 0, (openBySpace.get(t.space_id || 0) || 0) + 1);
  const known = new Set(spaces.map((s) => s.id));
  const rows = [...spaces, { id: 0, name_ar: 'بلا مساحة', name_en: 'No space', color: '#8A8F8C' }]
    .map((s) => {
      // مهام مساحة مؤرشفة تُحسب مع «بلا مساحة»
      const pick = (m) => (s.id === 0 ? [...m].filter(([k]) => !known.has(k)).reduce((a, [, v]) => a + v, 0) : m.get(s.id) || 0);
      return { id: s.id, name_ar: s.name_ar, name_en: s.name_en, color: s.color, open: pick(openBySpace), done_30: pick(doneBySpace) };
    })
    .filter((s) => s.open || s.done_30);
  const last = week[weeks - 1].done; const prev = week[weeks - 2]?.done ?? 0;
  return {
    weeks: week,
    done_7: last,
    done_prev_7: prev,
    cycle_days: { avg: round1(avg(cycle)), median: round1(median(cycle)), n: cycle.length },
    open: { count: open.length, avg_age: round1(avg(ages)), stale_14: ages.filter((a) => a > 14).length,
      overdue: open.filter((t) => t.due && t.due < today).length },
    spaces: rows,
  };
}

// ملخص الأسبوع في القيادة: ما أُنجز في آخر 7 أيام (المتأخر والمستحق يُحسبان في الواجهة من المهام المفتوحة)
export async function week(db, now = Date.now()) {
  // done_at يُكتب بصيغة ISO، وقد يغيب في بيانات قديمة فيُقارن updated_at بصيغته
  const iso = new Date(now - 7 * DAY).toISOString();
  const sql = iso.slice(0, 19).replace('T', ' ');
  const { results } = await db.prepare(`SELECT id, title, space_id, project_id, COALESCE(done_at, updated_at) AS done_at FROM tasks
      WHERE status = 'done' AND (done_at >= ? OR (done_at IS NULL AND updated_at >= ?))
      ORDER BY COALESCE(done_at, updated_at) DESC LIMIT 200`).bind(iso, sql).all();
  return { done_n: results.length, done: results.slice(0, 6) };
}
