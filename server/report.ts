import { SITE } from '../src/app/core/config/site.config';
import { DAY, Env } from './env';
import { sendMail } from './mail';
import { polishTime } from './reminders';

/** W poniedziałek o 7:00 same liczby dla właściciela, bez adresów i innych danych osób. */
export async function sendWeeklyReport(env: Env, now: number): Promise<void> {
  const { day, hour } = polishTime(now);
  if (!SITE.email || hour !== 7 || new Date(`${day}T00:00:00Z`).getUTCDay() !== 1) return;
  const from = now - 7 * DAY;
  const n = (await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE created_at > ?1) AS newUsers,
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM orders WHERE paid_at > ?1) AS sold,
       (SELECT COALESCE(SUM(amount), 0) FROM orders WHERE paid_at > ?1) AS income,
       (SELECT COUNT(*) FROM orders WHERE paid_at IS NOT NULL AND withdrawn_at > ?1) AS withdrawn,
       (SELECT COUNT(*) FROM orders WHERE status = 'withdrawn') AS waiting,
       (SELECT COUNT(*) FROM orders WHERE created_at > ?1 AND paid_at IS NULL) AS unpaid,
       (SELECT COUNT(*) FROM orders WHERE status = 'paid') AS pro,
       (SELECT COUNT(*) FROM reminders) AS reminders,
       (SELECT COUNT(*) FROM progress) AS synced`,
  )
    .bind(from)
    .first<Record<string, number>>())!;
  await sendMail(env, SITE.email, `Tydzień: sprzedaż ${n['sold']}, nowe konta ${n['newUsers']}`, [
    'Ostatnie 7 dni',
    `Nowe konta: ${n['newUsers']}`,
    `Sprzedane PRO: ${n['sold']}, razem ${(n['income'] / 100).toFixed(2).replace('.', ',')} zł`,
    `Zamówienia bez płatności: ${n['unpaid']}`,
    `Odstąpienia: ${n['withdrawn']}`,
    '',
    'Ogółem',
    `Konta: ${n['users']}`,
    `Aktywne PRO: ${n['pro']}`,
    `Włączone przypomnienia: ${n['reminders']}`,
    `Zapis postępu na koncie: ${n['synced']}`,
    ...(n['waiting'] ? ['', `Uwaga: zwroty w toku: ${n['waiting']}. Sprawdź je w Stripe.`] : []),
  ]);
}
