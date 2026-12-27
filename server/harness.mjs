import { build } from 'esbuild';
import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare';
import Stripe from 'stripe';

const SECRET = 'whsec_test';
const here = (p) => new URL(p, import.meta.url);

/** Worker w workerd z podstawionym Stripe i Resend. `assets` podaje pliki strony (testy w przeglądarce). */
export async function startServer({
  operator = 'Test sp. z o.o.',
  port,
  site = 'https://test.example',
  assets,
  googleId = 'klient.apps.googleusercontent.com',
} = {}) {
  const { outputFiles } = await build({
    entryPoints: [here('worker.ts').pathname],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    conditions: ['workerd', 'worker', 'browser'],
    external: ['node:*', 'cloudflare:*'],
    logLevel: 'error',
    plugins: [
      {
        name: 'operator',
        setup: (b) =>
          b.onLoad({ filter: /site\.config\.ts$/ }, () => ({
            loader: 'ts',
            contents: `export const SITE = ${JSON.stringify({ name: 'Trener', url: site, operator, email: operator && 'biuro@test.example' })};`,
          })),
      },
    ],
  });

  const mails = [];
  const stripe = { sessions: [], refunds: [] };
  /** Dane, które „Google” wpisze do tokenu, i ostatnie żądanie o token. */
  const google = { claims: {}, last: null, down: false };
  const down = { stripe: false, mail: false };
  const outbound = async (req) => {
    const url = new URL(req.url);
    const text = await req.text();
    if (url.host === 'api.resend.com') {
      if (down.mail) return new Response('{}', { status: 500 });
      mails.push(...[JSON.parse(text)].flat());
      return Response.json({ id: 'mail' });
    }
    if (url.href === 'https://oauth2.googleapis.com/token') {
      google.last = Object.fromEntries(new URLSearchParams(text));
      if (google.down) return Response.json({ error: 'invalid_grant' }, { status: 400 });
      const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
      return Response.json({ id_token: `${part({ alg: 'RS256' })}.${part(google.claims)}.x` });
    }
    if (url.host === 'api.stripe.com') {
      if (down.stripe) return Response.json({ error: { message: 'down' } }, { status: 400 });
      const form = Object.fromEntries(new URLSearchParams(text));
      if (url.pathname === '/v1/refunds') {
        stripe.refunds.push(form);
        return Response.json({ id: 're_1', object: 'refund' });
      }
      stripe.sessions.push(form);
      return Response.json({ id: 'cs_1', object: 'checkout.session', url: `${site}/test-stripe` });
    }
    throw new Error(`Nieoczekiwane połączenie: ${url.host}`);
  };

  const mf = new Miniflare(
    convertV4MiniflareOptions({
      port,
      modules: true,
      script: outputFiles[0].text,
      compatibilityDate: '2026-12-01',
      d1Databases: ['DB'],
      bindings: {
        SITE_URL: site,
        MAIL_FROM: 'test@test.example',
        PRO_PRICE: 9900,
        RESEND_API_KEY: 're_test',
        ...(googleId && { GOOGLE_CLIENT_ID: googleId, GOOGLE_CLIENT_SECRET: 'tajne' }),
        STRIPE_SECRET_KEY: 'sk_test_x',
        STRIPE_WEBHOOK_SECRET: SECRET,
      },
      serviceBindings: { ASSETS: assets ?? (() => new Response('assets')) },
      outboundService: outbound,
    }),
  );
  const db = await mf.getD1Database('DB');
  for (const f of readdirSync(here('migrations')).sort())
    for (const sql of readFileSync(here(`migrations/${f}`), 'utf8')
      .replace(/--.*$/gm, '')
      .split(';'))
      if (sql.trim()) await db.prepare(sql).run();

  const call = (path, init) => mf.dispatchFetch(site + path, init);
  const client = () => ({
    cookie: '',
    get(path) {
      return call(path, { headers: { Cookie: this.cookie } });
    },
    async me() {
      return (await this.get('/api/me')).json();
    },
    async post(path, body = {}, headers = {}) {
      const all = {
        Origin: site,
        Cookie: this.cookie,
        'Content-Type': 'application/json',
        ...headers,
      };
      for (const k of Object.keys(all)) if (all[k] === undefined) delete all[k];
      const res = await call(path, { method: 'POST', body: JSON.stringify(body), headers: all });
      const set = res.headers.get('set-cookie');
      if (set) this.cookie = set.split(';')[0];
      return res;
    },
  });
  const TOKEN = /#token=([\w-]+)/;
  const lastToken = (email) =>
    mails.findLast((m) => TOKEN.test(m.text) && (!email || m.to === email)).text.match(TOKEN)[1];

  const hook = async (type, object, { secret = SECRET } = {}) => {
    const payload = JSON.stringify({
      id: 'evt',
      object: 'event',
      type,
      created: Math.floor(Date.now() / 1000),
      data: { object },
    });
    const header = await Stripe.webhooks.generateTestHeaderStringAsync({ payload, secret });
    return call('/api/stripe/webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': header },
    });
  };

  return {
    mf,
    mails,
    stripe,
    google,
    call,
    down,
    client,
    lastToken,
    rows: async (table) => (await db.prepare(`SELECT * FROM ${table}`).all()).results,
    exec: (sql) => db.prepare(sql).run(),
    async login(email, password = 'tajne haslo 1') {
      const c = client();
      await c.post('/api/auth/request', { email });
      await c.post('/api/auth/password', { token: lastToken(email), password });
      return c;
    },
    paid: ({ id, intent, status = 'paid', type = 'checkout.session.completed' }, opts) =>
      hook(
        type,
        {
          object: 'checkout.session',
          client_reference_id: id,
          payment_intent: intent,
          payment_status: status,
        },
        opts,
      ),
    refunded: (intent) =>
      hook('charge.refunded', { object: 'charge', payment_intent: intent, refunded: true }),
    async reset() {
      for (const t of [
        'progress',
        'reminders',
        'sessions',
        'login_tokens',
        'login_attempts',
        'orders',
        'users',
      ])
        await db.prepare(`DELETE FROM ${t}`).run();
      mails.length = stripe.sessions.length = stripe.refunds.length = 0;
      down.stripe = down.mail = google.down = false;
      google.claims = {};
    },
    async cron(time) {
      const worker = await mf.getWorker();
      return worker.scheduled({ scheduledTime: new Date(time), cron: '0 * * * *' });
    },
    stop: () => mf.dispose(),
  };
}
