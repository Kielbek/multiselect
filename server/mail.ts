import { SITE } from '../src/app/core/config/site.config';
import { Env } from './env';

export async function sendMail(
  env: Env,
  to: string,
  subject: string,
  lines: string[],
): Promise<void> {
  const text = [...lines, '', SITE.name, env.SITE_URL, SITE.operator ?? ''].join('\n').trim();
  if (env.MAIL_LOG) {
    console.log(`MAIL ${to} | ${subject}\n${text}`);
    return;
  }
  if (!env.RESEND_API_KEY) throw new Error('Brak RESEND_API_KEY');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, text }),
  });
  if (!res.ok) throw new Error(`Resend: ${res.status}`);
}

/** Sprawy, które wymagają człowieka. Awaria maila nie może przerwać głównej operacji. */
export async function notifyOperator(env: Env, subject: string, lines: string[]): Promise<void> {
  console.error(subject, lines.join(' '));
  if (SITE.email) await sendMail(env, SITE.email, subject, lines).catch((e) => console.error(e));
}
