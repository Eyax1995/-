// الصفحة العامة: تعرض ما جعله المالك «علنياً» فقط
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EN = {
  enter: 'Owner sign-in', kicker: 'Operations room · Jeddah', h1: 'All my work<br>in one orbit.',
  lede: 'This is where I run my projects and tasks, with agents working around the clock: watching deadlines, ordering priorities and proposing the next step.',
  f1: 'public projects', f2: 'tasks completed in 30 days', f3: 'agents running now', work: 'What I am working on', loading: 'Loading…',
  how: 'How the room works', s1h: 'An orbit for every workspace', s1p: 'Each venture has its own ring, so the whole picture fits in one glance.',
  s2h: 'Agents that never sleep', s2p: 'They review the work around the clock and raise what needs a decision.',
  s3h: 'The decision stays with me', s3p: 'An agent proposes; I approve or reject from my phone.',
  none: 'No public projects yet.', done: 'done', status: { idea: 'Idea', active: 'Active', paused: 'Paused', done: 'Done' },
};
const AR = { none: 'لا مشاريع معلنة بعد.', done: 'منجز', status: { idea: 'فكرة', active: 'نشط', paused: 'متوقف', done: 'منجز' } };
let lang = 'ar';
try { if (localStorage.getItem('ex_lang') === 'en') lang = 'en'; } catch { /* تجاهل */ }
const original = {};
document.querySelectorAll('[data-i]').forEach((el) => { original[el.dataset.i] = el.innerHTML; });
let data = { spaces: [], projects: [], stats: { agents: 0, done_30d: 0 } };

function paint() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach((el) => { el.innerHTML = lang === 'en' ? EN[el.dataset.i] : original[el.dataset.i]; });
  $('#lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  const L = lang === 'en' ? EN : AR;
  $('#f-projects').textContent = data.projects.length;
  $('#f-done').textContent = data.stats.done_30d;
  $('#f-agents').textContent = data.stats.agents;
  $('#count').textContent = data.projects.length || '';
  $('#projects').innerHTML = data.projects.map((p) => {
    const s = data.spaces.find((x) => x.id === p.space_id);
    const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
    const tag = p.url ? 'a' : 'article';
    return `<${tag} class="card pcard" ${p.url ? `href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"` : ''}>
      <span class="eyebrow">${s ? `<i class="dot" style="background:${esc(s.color)}"></i>${esc(lang === 'ar' ? s.name_ar : s.name_en)}` : ''}</span>
      <h3>${esc(p.title)}</h3>${p.summary ? `<p style="color:var(--mute);font-size:14px">${esc(p.summary)}</p>` : ''}
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="between"><span class="num eyebrow">${pct}% ${L.done}</span><span class="badge">${L.status[p.status] || ''}</span></div></${tag}>`;
  }).join('') || `<p class="empty">${L.none}</p>`;
}

$('#lang').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  try { localStorage.setItem('ex_lang', lang); } catch { /* تجاهل */ }
  paint();
});

paint();
fetch('/api/public').then((r) => (r.ok ? r.json() : data)).catch(() => data).then(async (d) => {
  data = d; paint();
  try {
    const { mountScene } = await import('/vendor/scene.js');
    const tip = $('#tip');
    const agents = Array.from({ length: Math.min(d.stats.agents, 6) }, (_, i) => ({ enabled: 1, color: ['#3DDC97', '#FF5A36', '#7AA2FF', '#F2B84B'][i % 4] }));
    mountScene($('#orbit'), { spaces: d.spaces, projects: d.projects.map((p) => ({ ...p, open: p.total - p.done })), agents }, {
      onHover(p, x, y) {
        if (!p) { tip.hidden = true; return; }
        tip.hidden = false; tip.textContent = p.title; tip.style.left = `${x}px`; tip.style.top = `${y}px`;
      },
      onPick(p) { if (p.url) window.open(p.url, '_blank', 'noopener'); },
      shift: document.documentElement.dir === 'rtl' ? -0.55 : 0.55,
    });
  } catch { /* بلا WebGL تبقى الصفحة كاملة بلا المجسّم */ }
});
