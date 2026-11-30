// موصّلات الأنظمة: Cloudflare ومنصة نُبل وابتكار. المفاتيح من الخزنة المشفّرة.
import { fail, str } from './core.js';
import { unseal } from './totp.js';

const CF = 'https://api.cloudflare.com/client/v4';
const HUB = 'https://nubl-ebtikar.online/marketing/hub/api';

async function secret(env, db, name, missing) {
  if (!env.ENC_KEY) fail(503, 'مفتاح التشفير غير مضبوط في الخادم');
  const row = await db.prepare('SELECT sealed FROM vault WHERE name = ?').bind(name).first();
  if (!row) fail(400, missing);
  return unseal(env.ENC_KEY, row.sealed);
}

// اتصال خارجي: انقطاع الشبكة أو المهلة يعود برسالة واضحة لا بخطأ داخلي
async function reach(send, url, init, label) {
  try { return await send(url, { ...init, signal: AbortSignal.timeout(15000) }); }
  catch { fail(502, `تعذّر الاتصال بـ ${label}`); }
}

async function cf(token, path, init = {}, send = fetch) {
  const res = await reach(send, `${CF}${path}`, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.headers || {}) } }, 'Cloudflare');
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    fail(502, `Cloudflare: ${str(data.errors?.[0]?.message, 200) || res.status}`);
  }
  return data.result;
}

// نظرة واحدة على كل ما في الحساب: النطاقات، مشاريع Pages وآخر نشر لها، العمّال
export async function cfOverview(env, db, send = fetch) {
  const token = await secret(env, db, 'cloudflare_token', 'أضف رمز Cloudflare أولاً');
  const accounts = await cf(token, '/accounts?per_page=5', {}, send);
  if (!accounts?.length) fail(502, 'Cloudflare: الرمز لا يرى أي حساب');
  const account = accounts[0];
  const part = async (fn) => { try { return await fn(); } catch (e) { return { error: e.message }; } };
  const [zones, pages, workers] = await Promise.all([
    part(async () => (await cf(token, '/zones?per_page=50', {}, send)).map((z) => ({ name: z.name, status: z.status }))),
    part(async () => (await cf(token, `/accounts/${account.id}/pages/projects?per_page=50`, {}, send)).map((p) => ({
      name: p.name, domains: (p.domains || []).filter((d) => !d.endsWith('.pages.dev')), branch: p.production_branch,
      last: p.latest_deployment ? {
        at: p.latest_deployment.created_on, stage: p.latest_deployment.latest_stage?.name, status: p.latest_deployment.latest_stage?.status,
        commit: str(p.latest_deployment.deployment_trigger?.metadata?.commit_message, 80),
      } : null,
      git: Boolean(p.source),
    }))),
    part(async () => (await cf(token, `/accounts/${account.id}/workers/scripts`, {}, send)).map((w) => ({ name: w.id, modified: w.modified_on }))),
  ]);
  return { account: account.name, zones, pages, workers };
}

// إعادة نشر مشروع Pages مربوط بمستودع، من فرع الإنتاج
export async function cfDeploy(env, db, project, send = fetch) {
  const name = str(project, 60);
  if (!/^[a-z0-9][a-z0-9-]{0,57}$/.test(name)) fail(400, 'اسم المشروع غير صحيح');
  const token = await secret(env, db, 'cloudflare_token', 'أضف رمز Cloudflare أولاً');
  const account = (await cf(token, '/accounts?per_page=5', {}, send))[0];
  const p = await cf(token, `/accounts/${account.id}/pages/projects/${name}`, {}, send);
  if (!p.source) fail(400, 'هذا المشروع غير مربوط بمستودع، فلا يُعاد نشره من هنا');
  const form = new FormData();
  form.append('branch', p.production_branch);
  const d = await cf(token, `/accounts/${account.id}/pages/projects/${name}/deployments`, { method: 'POST', body: form }, send);
  return { id: d.id, url: d.url };
}

// منصة نُبل وابتكار: مهام اليوم والمتابعات والمحتوى لصاحب المفتاح
export async function hubOverview(env, db, send = fetch) {
  const key = await secret(env, db, 'nubl_hub_key', 'أضف مفتاح منصة نُبل أولاً');
  const res = await reach(send, `${HUB}/myday`, { headers: { authorization: `Bearer ${key}` } }, 'منصة نُبل');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) fail(502, `منصة نُبل: ${str(data.error, 200) || res.status}`);
  const link = (id) => `https://nubl-ebtikar.online/marketing/hub/#/tasks/${id}`;
  return {
    today: data.today, tasks_open: Number(data.tasks_open) || 0,
    tasks: (data.tasks || []).slice(0, 30).map((t) => ({
      id: t.id, number: str(t.number, 20), title: str(t.title, 200), status: str(t.status, 30), priority: str(t.priority, 20),
      due: str(t.due_date, 10) || null, client: str(t.client, 80) || null, link: link(t.id),
    })),
    followups: (data.followups || []).slice(0, 20).map((f) => ({ id: f.id, name: str(f.name, 80), company: str(f.company, 80), due: str(f.next_followup, 10), status: str(f.status, 30) })),
    content: (data.content || []).slice(0, 20).map((c) => ({ id: c.id, title: str(c.title, 200), client: str(c.client, 80), date: str(c.publish_date, 10), status: str(c.status, 30), platform: str(c.platform, 30) })),
  };
}
