// اختبارات التحقق بخطوتين وخزنة المفاتيح
import { base32, unbase32, totpAt, verifyTotp, seal, unseal, newSecret } from '../functions/_lib/totp.js';
let passed = 0; let failed = 0;
const check = (name, cond, detail = '') => { if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name} ${detail}`); } };
const rfc = new TextEncoder().encode('12345678901234567890');
console.log('TOTP');
check('متجه RFC 6238 عند T=59', await totpAt(rfc, 1) === '287082', await totpAt(rfc, 1));
check('متجه RFC 6238 عند T=1111111109', await totpAt(rfc, 37037036) === '081804');
check('base32 ذهاباً وإياباً', new TextDecoder().decode(unbase32(base32(rfc))) === '12345678901234567890' && base32(rfc) === 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
const sec = base32(rfc); const now = 37037036 * 30000 + 5000;
check('الرمز الحالي مقبول', await verifyTotp(sec, '081804', 0, now) === 37037036);
check('رمز الخطوة السابقة مقبول ضمن النافذة', await verifyTotp(sec, await totpAt(rfc, 37037035), 0, now) === 37037035);
check('إعادة استخدام الرمز مرفوضة', await verifyTotp(sec, '081804', 37037036, now) === null);
check('رمز قديم خارج النافذة مرفوض', await verifyTotp(sec, await totpAt(rfc, 37037030), 0, now) === null);
check('رمز غير رقمي مرفوض', await verifyTotp(sec, 'abcdef', 0, now) === null && await verifyTotp(sec, '', 0, now) === null);
check('سر جديد طوله 32 حرفاً', /^[A-Z2-7]{32}$/.test(newSecret()));
const sealed = await seal('k1', 'sk-secret-value');
check('التشفير يُفك بالمفتاح نفسه فقط', await unseal('k1', sealed) === 'sk-secret-value' && !sealed.includes('secret')
  && await unseal('k2', sealed).then(() => false, () => true));

if (process.env.BASE) {
  console.log('واجهة الخادم');
  const base = process.env.BASE; let jar = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) jar = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const pw = 'long-password-1';
  await call('POST', '/api/login', { password: pw });
  check('مفتاح قصير مرفوض', (await call('POST', '/api/vault', { name: 'anthropic', value: 'short' })).status === 400);
  check('مزوّد مجهول مرفوض', (await call('POST', '/api/vault', { name: 'evil', value: 'x'.repeat(40) })).status === 400);
  const key = 'sk-ant-test-' + 'a'.repeat(40) + 'WXYZ';
  check('حفظ المفتاح', (await call('POST', '/api/vault', { name: 'anthropic', value: key })).status === 200);
  let s = (await call('GET', '/api/state')).data;
  check('المفتاح يفعّل الذكاء ولا يظهر في الحالة', s.flags.ai === true && s.vault[0].hint === '…WXYZ' && !JSON.stringify(s).includes(key));
  check('ولا في التصدير', !JSON.stringify((await call('GET', '/api/export')).data).includes(key));
  await call('DELETE', '/api/vault/anthropic');
  check('حذف المفتاح يوقف الذكاء', (await call('GET', '/api/state')).data.flags.ai === false);

  check('بدء 2FA بكلمة مرور خاطئة مرفوض', (await call('POST', '/api/2fa/start', { password: 'nope' })).status === 403);
  const st = await call('POST', '/api/2fa/start', { password: pw });
  check('بدء الإعداد يعيد السر', st.status === 200 && /^[A-Z2-7]{32}$/.test(st.data.secret) && st.data.uri.startsWith('otpauth://totp/EYAX:'));
  check('رمز خاطئ لا يفعّل', (await call('POST', '/api/2fa/enable', { code: '000000' })).status === 400);
  const code = () => totpAt(unbase32(st.data.secret), Math.floor(Date.now() / 30000));
  const en = await call('POST', '/api/2fa/enable', { code: await code() });
  check('التفعيل يعيد 8 رموز استرداد', en.status === 200 && en.data.recovery.length === 8);
  s = (await call('GET', '/api/state')).data;
  check('الحالة مفعّلة والسر غير مكشوف', s.flags.totp === true && !JSON.stringify(s).includes(st.data.secret));
  const old = jar; jar = '';
  const l1 = await call('POST', '/api/login', { password: pw });
  check('الدخول بكلمة المرور وحدها يطلب الرمز', l1.status === 401 && l1.data.need_code === true && !jar);
  check('رمز خاطئ مرفوض', (await call('POST', '/api/login', { password: pw, code: '123456' })).status === 401);
  check('الرمز المستخدم في التفعيل لا يُعاد استخدامه', (await call('POST', '/api/login', { password: pw, code: await code() })).status === 401);
  const l2 = await call('POST', '/api/login', { password: pw, code: en.data.recovery[0] });
  check('رمز الاسترداد يدخل', l2.status === 200 && Boolean(jar));
  jar = '';
  check('ورمز الاسترداد لا يعمل مرتين', (await call('POST', '/api/login', { password: pw, code: en.data.recovery[0] })).status === 401);
  jar = old;
  check('الإيقاف يتطلب الرمز', (await call('POST', '/api/2fa/disable', { password: pw, code: '000000' })).status === 403);
  check('الإيقاف برمز استرداد', (await call('POST', '/api/2fa/disable', { password: pw, code: en.data.recovery[1] })).status === 200);
  jar = '';
  check('بعد الإيقاف الدخول بكلمة المرور', (await call('POST', '/api/login', { password: pw })).status === 200);
}
console.log(`\n${passed} نجح · ${failed} فشل`);
process.exit(failed ? 1 : 0);
