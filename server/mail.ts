import { SITE } from '../src/app/core/config/site.config';
import { Env } from './env';
import { owner } from './owner';

export interface Mail {
  to: string;
  subject: string;
  lines: string[];
  headers?: Record<string, string>;
}

async function send(env: Env, path: string, mails: Mail[]): Promise<void> {
  const ready = mails.map(({ to, subject, lines, headers }) => ({
    from: env.MAIL_FROM,
    to,
    subject,
    text: [...lines, '', SITE.name, env.SITE_URL, owner(env)?.operator ?? ''].join('\n').trim(),
    headers,
  }));
  if (env.MAIL_LOG) {
    for (const m of ready) console.log(`MAIL ${m.to} | ${m.subject}\n${m.text}`);
    return;
  }
  if (!env.RESEND_API_KEY) throw new Error('Brak RESEND_API_KEY');
  const res = await fetch(`https://api.resend.com/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(path === 'emails' ? ready[0] : ready),
  });
  if (!res.ok) throw new Error(`Resend: ${res.status}`);
}

export const sendMail = (env: Env, to: string, subject: string, lines: string[]) =>
  send(env, 'emails', [{ to, subject, lines }]);

/** Do 100 wiadomości w jednym żądaniu. */
export const sendBatch = (env: Env, mails: Mail[]) => send(env, 'emails/batch', mails);

/** Sprawy, które wymagają człowieka. Awaria maila nie może przerwać głównej operacji. */
export async function notifyOperator(env: Env, subject: string, lines: string[]): Promise<void> {
  console.error(subject, lines.join(' '));
  const to = owner(env)?.email;
  if (to) await sendMail(env, to, subject, lines).catch((e) => console.error(e));
}
