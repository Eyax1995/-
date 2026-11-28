// تنفيذ أي مقترح: مهام المنصة، أو فعل خارجي على حساب Google
import { fail, log } from './core.js';
import { applyProposal } from './work.js';
import { accountById, createEvent, sendEmail } from './google.js';

export const EXTERNAL = ['create_event', 'send_email'];

export async function applyAny(env, db, kind, payload, actor, source, send) {
  if (!EXTERNAL.includes(kind)) return applyProposal(db, kind, payload, actor, source);
  const acc = await accountById(db, payload.account_id);
  if (acc.status !== 'ok') fail(409, `حساب ${acc.email} يحتاج إعادة ربط`);
  if (kind === 'create_event') {
    const r = await createEvent(env, db, acc, payload, send);
    await log(db, actor, 'google.event', `${payload.summary} · ${acc.label || acc.email}`, `gcal:${r.event_id}`);
    return r;
  }
  const r = await sendEmail(env, db, acc, payload, send);
  await log(db, actor, 'google.email', `${payload.subject} ← ${payload.to}`, `gmail:${r.message_id}`);
  return r;
}
