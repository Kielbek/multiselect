// Start na własnym serwerze (Docker). Konfiguracja ze zmiennych, wzór w deploy/.env.example.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { owner } from '../owner.ts';
import { createApp, openDatabase, runHourly } from './app.mjs';

const { SITE_URL, DATA_DIR = './data', PORT = '4000' } = process.env;
if (!/^https?:\/\/[^/]+$/.test(SITE_URL ?? '')) {
  console.error('Ustaw SITE_URL, na przykład https://kursdopolicji.pl');
  process.exit(1);
}
const here = import.meta.dirname;
mkdirSync(DATA_DIR, { recursive: true });
const DB = openDatabase(join(DATA_DIR, 'baza.db'), join(here, 'migrations'));
const env = { ...process.env, PRO_PRICE: Number(process.env.PRO_PRICE || 9900), DB };

// SHELL wstawia build z wrangler.jsonc.
const server = createApp({ env, dir: join(here, 'browser'), shell: SHELL });
server.listen(Number(PORT), () => {
  const state = (...keys) => (keys.every((k) => env[k]) ? 'tak' : 'BRAK KLUCZY');
  console.log(
    `${SITE_URL} na porcie ${PORT}. Maile: ${env.MAIL_LOG ? 'tylko w logach' : state('RESEND_API_KEY')}, ` +
      `Google: ${state('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET')}, ` +
      `Stripe: ${state('STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET')}, ` +
      `dane właściciela: ${owner(env) ? 'tak' : 'BRAK (OPERATOR, CONTACT_EMAIL)'}`,
  );
});

const tick = () =>
  runHourly(env, () => DB.backup(join(DATA_DIR, 'kopia.db'))).catch((e) =>
    console.error('kopia', e),
  );
void tick();
const timer = setInterval(tick, 60_000);

for (const signal of ['SIGTERM', 'SIGINT'])
  process.on(signal, () => {
    clearInterval(timer);
    server.close(() => {
      DB.close();
      process.exit(0);
    });
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 8000).unref();
  });
