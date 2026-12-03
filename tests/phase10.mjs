// اختبارات رسائل الخادم بالإنجليزية
//   node --no-warnings tests/phase10.mjs   (و BASE=http://localhost:8788 لاختبارات الخادم)
import { readdirSync, readFileSync } from 'node:fs';
import { tr, wantsEnglish, EN_MESSAGES } from '../functions/_lib/i18n.js';

let passed = 0; let failed = 0;
const check = (name, cond, detail = '') => { if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name} ${detail}`); } };

console.log('القاموس');
const req = (h) => ({ headers: new Headers(h) });
check('الإنجليزية حين يطلبها الرأس فقط', wantsEnglish(req({ 'x-lang': 'en' })) && !wantsEnglish(req({ 'x-lang': 'ar' })) && !wantsEnglish(req({})));
check('ترجمة رسالة معروفة', tr('غير موجود', true) === 'Not found' && tr('غير موجود', false) === 'غير موجود');
check('رسالة غير معروفة تبقى كما هي', tr('رسالة جديدة', true) === 'رسالة جديدة');
// كل رسالة ثابتة في الخادم لها ترجمة، حتى لا تُضاف رسالة جديدة وتُنسى
const files = [];
const walk = (d) => { for (const f of readdirSync(new URL(d, import.meta.url), { withFileTypes: true })) { if (f.isDirectory()) walk(`${d}${f.name}/`); else if (f.name.endsWith('.js')) files.push(`${d}${f.name}`); } };
walk('../functions/');
const msgs = new Set();
for (const f of files) for (const m of readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/fail\(\d+, '([^']+)'/g)) msgs.add(m[1]);
const missing = [...msgs].filter((m) => !EN_MESSAGES[m]);
check(`كل رسائل fail الثابتة مترجمة (${msgs.size})`, missing.length === 0, missing.join(' | '));
check('لا ترجمة فارغة أو بالعربية', Object.values(EN_MESSAGES).every((v) => v && !/[؀-ۿ]/.test(v)));

if (process.env.BASE) {
  console.log('واجهة الخادم');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  check('بلا دخول: الرسالة بالعربية افتراضياً', (await call('GET', '/api/state')).data.error === 'سجّل الدخول أولاً');
  check('وبالإنجليزية مع x-lang: en', (await call('GET', '/api/state', null, { 'x-lang': 'en' })).data.error === 'Sign in first');
  await call('POST', '/api/login', { password: process.env.PASS || 'long-password-1' });
  const r = await call('PUT', '/api/tasks/99999999', { title: 'x' }, { 'x-lang': 'en' });
  check('رسالة «غير موجود» بالإنجليزية', r.status === 404 && /not found/i.test(r.data.error), JSON.stringify(r.data));
  const v = await call('POST', '/api/tasks', { title: '' }, { 'x-lang': 'en' });
  check('رسالة التحقق بالإنجليزية', v.status === 400 && v.data.error === 'Task title is required', JSON.stringify(v.data));
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
