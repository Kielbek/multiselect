import { randomToken, requireUser } from './auth';
import { ApiError, DAY, Env, json } from './env';
import { Mail, sendBatch } from './mail';

const FREQS = ['daily', 'workdays', 'three'] as const;
type Freq = (typeof FREQS)[number];
const HOURS = [7, 12, 17, 20];
/** Bez daty testu przypomnienia same się kończą, żeby nie wysyłać ich w nieskończoność. */
const MAX_DAYS = 90;
const BATCH = 100;

const warsaw = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Warsaw',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});
export function polishTime(now: number) {
  const part = Object.fromEntries(warsaw.formatToParts(now).map((p) => [p.type, p.value]));
  return { day: `${part['year']}-${part['month']}-${part['day']}`, hour: Number(part['hour']) };
}
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const shift = (day: string, n: number) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10);

export interface Reminder {
  freq: Freq;
  hour: number;
  exam: string | null;
  until: string;
}

export const getReminder = (env: Env, userId: string) =>
  env.DB.prepare('SELECT freq, hour, exam, until FROM reminders WHERE user_id = ? AND until >= ?')
    .bind(userId, polishTime(Date.now()).day)
    .first<Reminder>();

export async function saveReminder(req: Request, env: Env, body: Record<string, unknown>) {
  const user = await requireUser(req, env);
  if (body['freq'] === null) {
    await env.DB.prepare('DELETE FROM reminders WHERE user_id = ?').bind(user.id).run();
    return json({ ok: true });
  }
  const freq = FREQS.find((f) => f === body['freq']);
  const hour = HOURS.find((h) => h === body['hour']);
  if (!freq || !hour) throw new ApiError(400, 'Wybierz dni i godzinę.');

  const now = polishTime(Date.now());
  const raw = body['exam'];
  // Data w innym formacie albo spoza kalendarza nie może trafić do bazy.
  const valid =
    typeof raw === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
    !Number.isNaN(utc(raw)) &&
    shift(raw, 0) === raw;
  const exam = valid && raw > now.day ? raw : null;
  const limit = shift(now.day, MAX_DAYS);
  const eve = exam && shift(exam, -1);
  await env.DB.prepare(
    `INSERT INTO reminders (user_id, freq, hour, exam, until, last_day, token)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
     ON CONFLICT (user_id) DO UPDATE SET freq = ?2, hour = ?3, exam = ?4, until = ?5,
       last_day = COALESCE(?6, last_day)`,
  )
    .bind(
      user.id,
      freq,
      hour,
      exam,
      eve && eve < limit ? eve : limit,
      // Godzina już minęła, więc pierwsza wiadomość pójdzie następnego dnia.
      hour <= now.hour ? now.day : null,
      randomToken(),
    )
    .run();
  return json({ ok: true });
}

const days = (n: number) => (n === 1 ? 'Test jest jutro.' : `Do testu zostało ${n} dni.`);

function message(env: Env, r: { email: string; exam: string | null; token: string }, day: string) {
  const stop = `${env.SITE_URL}/api/reminders/stop?t=${r.token}`;
  const left = r.exam ? Math.round((utc(r.exam) - utc(day)) / DAY) : null;
  return {
    to: r.email,
    subject:
      left === 1 ? 'Jutro test' : left ? `Nauka na dziś, ${left} dni do testu` : 'Nauka na dziś',
    lines: [
      ...(left ? [days(left)] : []),
      left === 1
        ? 'Dziś tylko krótka powtórka, a potem odpocznij. Przygotuj dokument tożsamości.'
        : 'Twój zestaw na dziś czeka. Zwykle zajmuje kilkanaście minut:',
      `${env.SITE_URL}/pulpit`,
      '',
      `Wyłącz przypomnienia: ${stop}`,
    ],
    headers: {
      'List-Unsubscribe': `<${stop}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  } satisfies Mail;
}

/** Uruchamiane co godzinę. Dzień zapisujemy przed wysyłką, żeby nikt nie dostał maila dwa razy. */
export async function sendReminders(env: Env, now: number): Promise<void> {
  const { day, hour } = polishTime(now);
  const weekday = new Date(utc(day)).getUTCDay();
  const freqs: Freq[] = ['daily'];
  if (weekday >= 1 && weekday <= 5) freqs.push('workdays');
  if (weekday === 1 || weekday === 3 || weekday === 5) freqs.push('three');
  await env.DB.prepare('DELETE FROM reminders WHERE until < ?').bind(day).run();

  for (let round = 0; round < 20; round++) {
    const { results } = await env.DB.prepare(
      `UPDATE reminders SET last_day = ?1
       WHERE user_id IN (
         SELECT user_id FROM reminders
         WHERE hour <= ?2 AND (last_day IS NULL OR last_day < ?1)
           AND freq IN (SELECT value FROM json_each(?3))
         LIMIT ${BATCH})
       RETURNING user_id, exam, token,
         (SELECT email FROM users WHERE users.id = reminders.user_id) AS email`,
    )
      .bind(day, hour, JSON.stringify(freqs))
      .all<{ user_id: string; exam: string | null; token: string; email: string }>();
    if (!results.length) return;
    try {
      await sendBatch(
        env,
        results.map((r) => message(env, r, day)),
      );
    } catch (e) {
      console.error('reminders', e);
      // Następna godzina spróbuje jeszcze raz.
      await env.DB.prepare(
        'UPDATE reminders SET last_day = NULL WHERE user_id IN (SELECT value FROM json_each(?))',
      )
        .bind(JSON.stringify(results.map((r) => r.user_id)))
        .run();
      return;
    }
    if (results.length < BATCH) return;
  }
}

const page = (body: string) =>
  new Response(
    `<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Przypomnienia</title><style>body{font:18px/1.5 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1rem;color:#14233b}button{font:inherit;font-weight:600;padding:.7rem 1.4rem;border:0;border-radius:6px;background:#17375e;color:#fff;cursor:pointer}a{color:#17375e}</style>${body}</html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy':
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
      },
    },
  );

/**
 * Link z maila działa bez logowania. Samo otwarcie pyta o potwierdzenie, bo skanery poczty
 * otwierają linki same. POST wysyła przycisk albo program pocztowy (RFC 8058).
 */
export async function stopReminder(req: Request, env: Env) {
  const token = new URL(req.url).searchParams.get('t') ?? '';
  if (req.method !== 'POST')
    return page(
      '<h1>Wyłączyć przypomnienia?</h1><form method="post"><button>Wyłącz przypomnienia</button></form>',
    );
  await env.DB.prepare('DELETE FROM reminders WHERE token = ?').bind(token).run();
  return page(
    '<h1>Przypomnienia są wyłączone</h1><p>Włączysz je znowu na stronie <a href="/konto">Konto</a>.</p>',
  );
}
