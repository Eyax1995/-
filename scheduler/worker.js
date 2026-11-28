// نبضة كل عشر دقائق: توقظ الوكلاء الذين حان موعدهم في مركز القيادة
export default {
  async scheduled(event, env, ctx) {
    const res = await fetch(env.TARGET, { method: 'POST', headers: { 'x-cron-key': env.CRON_KEY } });
    if (!res.ok) console.error('tick failed', res.status, await res.text());
  },
};
