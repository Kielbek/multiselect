// Testy API w prawdziwym środowisku Workers (workerd) z bazą D1. Stripe i Resend są podstawione.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { startServer } from './harness.mjs';

const DAY = 86_400_000;
let s;
before(async () => (s = await startServer()));
after(() => s.stop());
beforeEach(() => s.reset());

const buy = async (user, over = {}) => {
  const res = await user.post('/api/checkout', { terms: true });
  assert.equal(res.status, 200);
  const order = s.stripe.sessions.at(-1).client_reference_id;
  const event = { id: order, intent: `pi_${order}`, ...over };
  return { order, event, res: await s.paid(event) };
};

const PASSWORD = 'zielony rower 7';

test('konto: link do hasła działa raz, a w bazie nie ma jawnych tokenów', async () => {
  const user = s.client();
  assert.equal((await user.post('/api/auth/request', { email: ' Jan@Example.com ' })).status, 200);
  const token = s.lastToken();
  assert.equal(s.mails.at(-1).to, 'jan@example.com');
  const short = await user.post('/api/auth/password', { token, password: 'krótkie' });
  assert.equal(short.status, 400, 'za krótkie hasło nie zużywa linku');
  const res = await user.post('/api/auth/password', { token, password: PASSWORD });
  const cookie = res.headers.get('set-cookie');
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', '__Host-'])
    assert.match(cookie, new RegExp(flag));
  assert.equal((await user.me()).user.email, 'jan@example.com');
  assert.equal(
    (await s.client().post('/api/auth/password', { token, password: PASSWORD })).status,
    400,
  );
  const dump = JSON.stringify([
    await s.rows('sessions'),
    await s.rows('login_tokens'),
    await s.rows('users'),
  ]);
  assert.ok(!dump.includes(PASSWORD));
  assert.ok(!dump.includes(token) && !dump.includes(user.cookie.split('=')[1]));

  await user.post('/api/auth/logout');
  const old = s.client();
  old.cookie = cookie.split(';')[0];
  assert.equal((await old.me()).user, null, 'stare ciasteczko nie działa po wylogowaniu');
});

test('wygasły link nie loguje', async () => {
  await s.client().post('/api/auth/request', { email: 'a@b.pl' });
  await s.exec('UPDATE login_tokens SET expires_at = 1');
  assert.equal(
    (await s.client().post('/api/auth/password', { token: s.lastToken(), password: PASSWORD }))
      .status,
    400,
  );
});

test('hasło: loguje, a zły adres i złe hasło dają tę samą odpowiedź', async () => {
  await s.login('jan@example.com', PASSWORD);
  const user = s.client();
  const ok = await user.post('/api/auth/login', { email: ' Jan@Example.com', password: PASSWORD });
  assert.equal(ok.status, 200);
  const me = await user.me();
  assert.equal(me.user.email, 'jan@example.com');
  assert.equal(me.user.password, true);

  const answers = [];
  for (const body of [
    { email: 'jan@example.com', password: 'zielony rower 8' },
    { email: 'nikt@example.com', password: PASSWORD },
    { email: 'jan@example.com' },
    { email: ['jan@example.com'], password: PASSWORD },
    {},
  ]) {
    const c = s.client();
    const res = await c.post('/api/auth/login', body);
    answers.push(`${res.status} ${await res.text()}`);
    assert.equal(c.cookie, '');
  }
  assert.equal(new Set(answers).size, 1);
  assert.match(answers[0], /^401 /);
});

test('hasło: limit prób, także równoległych, i odblokowanie nowym hasłem', async () => {
  await s.login('a@b.pl', PASSWORD);
  const attempt = (password) => s.client().post('/api/auth/login', { email: 'a@b.pl', password });
  const all = await Promise.all(Array.from({ length: 13 }, () => attempt('zgaduję hasło')));
  assert.equal(all.filter((r) => r.status === 401).length, 10);
  assert.equal(all.filter((r) => r.status === 429).length, 3);
  assert.equal((await attempt(PASSWORD)).status, 429);
  await s.login('a@b.pl', 'nowe dobre hasło');
  assert.equal((await attempt('nowe dobre hasło')).status, 200);
});

test('nowe hasło: stare nie działa, inne urządzenia są wylogowane, PRO zostaje', async () => {
  const old = await s.login('a@b.pl', PASSWORD);
  await buy(old);
  await s.client().post('/api/auth/request', { email: 'a@b.pl' });
  const spare = s.lastToken();
  const user = await s.login('a@b.pl', 'nowe dobre hasło');
  assert.equal((await user.me()).user.active, true);
  assert.equal((await old.me()).user, null);
  const login = (password) => s.client().post('/api/auth/login', { email: 'a@b.pl', password });
  assert.equal((await login(PASSWORD)).status, 401);
  const reused = await s.client().post('/api/auth/password', { token: spare, password: PASSWORD });
  assert.equal(reused.status, 400, 'poprzedni link przestał działać');
});

test('hasło: odrzuca łatwe do odgadnięcia', async () => {
  await s.client().post('/api/auth/request', { email: 'a@b.pl' });
  const token = s.lastToken();
  for (const password of [
    '1234567890',
    'aaaaaaaaaaaa',
    'Password123',
    'policja2027',
    'x'.repeat(129),
  ])
    assert.equal(
      (await s.client().post('/api/auth/password', { token, password })).status,
      400,
      password,
    );
});

test('limit próśb o link, także równoległych', async () => {
  const all = await Promise.all(
    Array.from({ length: 6 }, () => s.client().post('/api/auth/request', { email: 'a@b.pl' })),
  );
  assert.equal(all.filter((r) => r.status === 200).length, 3);
  assert.equal(all.filter((r) => r.status === 429).length, 3);
  assert.equal((await s.client().post('/api/auth/request', { email: 'zły' })).status, 400);
});

test('obca strona nie wykona akcji', async () => {
  for (const Origin of ['https://evil.example', undefined])
    assert.equal(
      (await s.client().post('/api/auth/request', { email: 'a@b.pl' }, { Origin })).status,
      403,
    );
  assert.equal(s.mails.length, 0);
});

test('pytania PRO tylko z opłaconym planem', async () => {
  assert.equal((await s.client().get('/api/questions')).status, 401);
  const user = await s.login('a@b.pl');
  assert.equal((await user.get('/api/questions')).status, 403);
  assert.equal((await user.post('/api/checkout', {})).status, 400, 'bez zgody na regulamin');
  const { res } = await buy(user);
  assert.equal(res.status, 200);
  const bank = await (await user.get('/api/questions')).json();
  assert.ok(bank.questions.length > 600);
  assert.ok(bank.questions.every((q) => q.tier === 'pro'));
  const sent = s.stripe.sessions.at(-1);
  assert.deepEqual(
    [sent['line_items[0][price_data][unit_amount]'], sent.mode],
    ['9900', 'payment'],
  );
  assert.match(s.mails.at(-1).subject, /Potwierdzenie zakupu/);
  for (const part of ['REGULAMIN', 'Test sp. z o.o.', '+48 600 000 000', 'Data zawarcia umowy'])
    assert.ok(s.mails.at(-1).text.includes(part), `mail po zakupie: ${part}`);
  await s.exec(`UPDATE orders SET paid_at = paid_at - ${3650 * DAY}`);
  assert.equal((await user.get('/api/questions')).status, 200, 'dostęp nie wygasa');
});

test('webhook: zły podpis, powtórka i niepotwierdzony przelew', async () => {
  const user = await s.login('a@b.pl');
  const { order, event } = await buy(user, { status: 'unpaid' });
  assert.equal((await user.me()).user.active, false);
  assert.equal((await s.paid(event, { secret: 'whsec_zly' })).status, 400);
  assert.equal((await user.me()).user.active, false);
  const paid = { ...event, status: 'paid', type: 'checkout.session.async_payment_succeeded' };
  await s.paid(paid);
  assert.equal((await user.me()).user.active, true);
  await s.paid(paid);
  assert.equal(s.mails.filter((m) => /zakupu/.test(m.subject)).length, 1);
  assert.equal((await s.paid({ ...paid, id: 'nieznane', intent: 'pi_x' })).status, 200);
  assert.equal((await user.me()).user.orders[0].id, order);
});

test('PRO kupuje się raz, a podwójna płatność trafia do sprzedawcy', async () => {
  const user = await s.login('a@b.pl');
  // Dwie karty z płatnością otwarte, zanim którakolwiek zostanie opłacona.
  await user.post('/api/checkout', { terms: true });
  const late = s.stripe.sessions.at(-1).client_reference_id;
  const first = await buy(user);
  assert.equal((await user.post('/api/checkout', { terms: true })).status, 409);
  await s.paid({ id: late, intent: 'pi_late' });
  assert.ok(s.mails.some((m) => /Podwójna płatność/.test(m.subject)));
  await s.refunded('pi_late');
  assert.equal((await user.me()).user.active, true, 'zwrot drugiej płatności nie zabiera PRO');
  await s.refunded(first.event.intent);
  assert.equal((await user.me()).user.active, false);
});

test('odstąpienie od umowy: zwrot, koniec dostępu, tylko własne i do 14 dni', async () => {
  const user = await s.login('a@b.pl');
  const { order, event } = await buy(user);
  const other = await s.login('c@d.pl');
  assert.equal((await other.post('/api/withdraw', { orderId: order })).status, 409);
  await s.exec(`UPDATE orders SET paid_at = paid_at - ${15 * DAY}`);
  assert.equal((await user.post('/api/withdraw', { orderId: order })).status, 409);
  await s.exec(`UPDATE orders SET paid_at = paid_at + ${15 * DAY}`);
  assert.equal((await user.post('/api/withdraw', { orderId: order })).status, 200);
  assert.equal((await user.post('/api/withdraw', { orderId: order })).status, 409);
  assert.deepEqual(
    s.stripe.refunds.map((r) => r.payment_intent),
    [event.intent],
  );
  assert.match(s.mails.at(-1).subject, /odstąpienia/);
  assert.equal((await user.get('/api/questions')).status, 403);
  await s.refunded(event.intent);
  assert.equal((await user.me()).user.orders[0].status, 'refunded');
});

test('usunięcie konta kasuje dane osobowe, a zamówienie zostaje', async () => {
  const user = await s.login('a@b.pl');
  await buy(user);
  assert.equal((await user.post('/api/account/delete')).status, 200);
  assert.equal((await user.me()).user, null);
  for (const t of ['users', 'sessions', 'login_tokens']) assert.equal((await s.rows(t)).length, 0);
  const orders = await s.rows('orders');
  assert.equal(orders.length, 1);
  assert.equal(orders[0].user_id, null);
});

const HOUR = 3_600_000;
/** Najbliższy dzień o danej nazwie, godzina UTC. */
const at = (weekday, hour) => {
  const d = new Date(Date.now() + DAY);
  while (d.getUTCDay() !== weekday) d.setTime(d.getTime() + DAY);
  return d.setUTCHours(hour, 0, 0, 0);
};
const iso = (t) => new Date(t).toISOString().slice(0, 10);

test('przypomnienia: w wybrane dni, po godzinie, raz dziennie', async () => {
  const user = await s.login('a@b.pl');
  const monday = at(1, 20);
  const save = { freq: 'workdays', hour: 17, exam: iso(monday + 10 * DAY) };
  assert.equal((await user.post('/api/reminders', save)).status, 200);
  assert.deepEqual((await user.me()).user.reminder, {
    ...save,
    until: iso(monday + 9 * DAY),
  });
  s.mails.length = 0;

  await s.cron(monday - 12 * HOUR); // 8:00 UTC to w Polsce 9:00 albo 10:00
  assert.equal(s.mails.length, 0, 'za wcześnie');
  await Promise.all([s.cron(monday), s.cron(monday)]);
  assert.equal(s.mails.length, 1, 'równoległe uruchomienia nie dublują');
  assert.equal(s.mails[0].to, 'a@b.pl');
  assert.match(s.mails[0].text, /Do testu zostało 10 dni/);
  assert.match(s.mails[0].headers['List-Unsubscribe'], /reminders\/stop\?t=/);
  await s.cron(monday + 5 * DAY);
  assert.equal(s.mails.length, 1, 'w sobotę cisza');
  await s.cron(monday + 9 * DAY);
  assert.equal(s.mails.at(-1).subject, 'Jutro test');
  await s.cron(monday + 10 * DAY);
  assert.equal(s.mails.length, 2);
  assert.equal((await s.rows('reminders')).length, 0, 'po teście nic nie zostaje');
});

test('przypomnienia: awaria poczty, wypisanie i złe dane', async () => {
  const user = await s.login('a@b.pl');
  for (const bad of [{}, { freq: 'daily', hour: 3 }, { freq: 'x', hour: 7 }])
    assert.equal((await user.post('/api/reminders', bad)).status, 400);
  assert.equal((await s.client().post('/api/reminders', { freq: 'daily', hour: 7 })).status, 401);
  await user.post('/api/reminders', { freq: 'daily', hour: 7, exam: '2099-02-31' });
  assert.equal((await user.me()).user.reminder.exam, null, 'nie ma takiego dnia');
  s.mails.length = 0;

  const t = at(2, 9);
  s.down.mail = true;
  await s.cron(t);
  s.down.mail = false;
  await s.cron(t + HOUR);
  assert.equal(s.mails.length, 1, 'po awarii idzie godzinę później');

  const link = s.mails[0].text.match(/https:\S+stop\S+/)[0];
  const path = link.replace('https://test.example', '');
  assert.match(await (await s.client().get(path)).text(), /Wyłączyć przypomnienia/);
  assert.ok((await user.me()).user.reminder, 'samo otwarcie linku nic nie zmienia');
  assert.equal((await s.client().post(path, {}, { Origin: undefined })).status, 200);
  assert.equal((await user.me()).user.reminder, null);

  await user.post('/api/reminders', { freq: 'daily', hour: 7 });
  await user.post('/api/reminders', { freq: null });
  assert.equal((await s.rows('reminders')).length, 0);
  await user.post('/api/reminders', { freq: 'daily', hour: 7 });
  await user.post('/api/account/delete');
  assert.equal((await s.rows('reminders')).length, 0);
});

test('postęp na koncie: wersje, konflikt, tylko własny i do usunięcia', async () => {
  const user = await s.login('a@b.pl');
  const state = (id) => ({
    cards: { [id]: { level: 1, due: '2027-01-02', t: 5 } },
    days: ['2027-01-01'],
    exam: null,
    started: { day: '2027-01-01', count: 1 },
  });
  assert.equal((await user.me()).user.sync, false);
  assert.equal((await (await user.get('/api/progress')).json()).data, null);

  const first = await user.post('/api/progress', { version: 0, data: state('a') });
  const { id, version } = await first.json();
  assert.equal(version, 1);
  assert.equal((await user.me()).user.sync, true);
  const both = await Promise.all(
    ['b', 'c'].map((x) => user.post('/api/progress', { version, data: state(x) })),
  );
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409], 'drugi zapis nie nadpisuje');
  const current = await both.find((r) => r.status === 409).json();
  assert.equal(current.version, 2);
  assert.equal(current.id, id);
  assert.equal((await user.post('/api/progress', { version: 0, data: state('z') })).status, 409);

  const other = await s.login('c@d.pl');
  assert.equal((await (await other.get('/api/progress')).json()).data, null);
  assert.equal((await s.client().get('/api/progress')).status, 401);
  for (const data of [null, 'x', { ...state('a'), days: ['x'] }, { ...state('a'), cards: null }])
    assert.equal((await user.post('/api/progress', { version: 2, data })).status, 400);
  const huge = { version: 2, data: { ...state('a'), x: 'y'.repeat(500_000) } };
  assert.equal((await user.post('/api/progress', huge)).status, 413);

  await user.post('/api/progress/delete');
  assert.equal((await user.me()).user.sync, false);
  await user.post('/api/progress', { version: 0, data: state('a') });
  await user.post('/api/account/delete');
  assert.equal((await s.rows('progress')).length, 0);
});

test('raport tygodniowy: raz w poniedziałek o 7, same liczby', async () => {
  const user = await s.login('klient@b.pl');
  await user.post('/api/checkout', { terms: true });
  const id = s.stripe.sessions.at(-1).client_reference_id;
  await s.paid({ id, intent: 'pi_raport' });
  await s.login('drugi@b.pl');
  s.mails.length = 0;
  // Pełny tydzień od teraz: dokładnie jeden poniedziałek o 7, niezależnie od pory uruchomienia.
  const start = Date.now();
  for (let h = 0; h < 7 * 24; h++) await s.cron(start + h * HOUR);
  assert.equal(s.mails.length, 1);
  const [mail] = s.mails;
  assert.equal(mail.to, 'biuro@test.example');
  assert.match(mail.text, /Nowe konta: 2\n/);
  assert.match(mail.text, /Sprzedane PRO: 1, razem 99,00 zł/);
  assert.doesNotMatch(mail.text, /@b\.pl/);
});

test('strona płatności ma nasz wygląd, a jego błąd nie blokuje sprzedaży', async () => {
  const user = await s.login('a@b.pl');
  assert.equal((await user.post('/api/checkout', { terms: true })).status, 200);
  const look = s.stripe.sessions.at(-1);
  assert.ok(look['branding_settings[display_name]']);
  assert.equal(look['branding_settings[button_color]'], '#1955ad');
  assert.match(look['branding_settings[icon][url]'], /\/icons\/512\.png$/);
  s.down.stripeLook = true;
  assert.equal((await user.post('/api/checkout', { terms: true })).status, 200);
  const plain = s.stripe.sessions.at(-1);
  assert.equal(plain['branding_settings[display_name]'], undefined);
  assert.equal(plain['line_items[0][price_data][unit_amount]'], '9900');
});

test('awaria Stripe i poczty daje czytelny błąd i nie zostawia śmieci', async () => {
  const user = await s.login('a@b.pl');
  s.down.stripe = true;
  const res = await user.post('/api/checkout', { terms: true });
  assert.equal(res.status, 502);
  assert.match((await res.json()).error, /Nie udało się/);
  assert.equal((await s.rows('orders')).length, 0);
  s.down.mail = true;
  assert.equal((await s.client().post('/api/auth/request', { email: 'x@y.pl' })).status, 502);
  assert.equal((await s.rows('login_tokens')).length, 0);
});

for (const operator of [null, 'Jan Kowalski, ul. Przykładowa 1, 00-001 Warszawa'])
  test(`sprzedaż jest zamknięta: ${operator ?? 'brak danych sprzedawcy'}`, async () => {
    const closed = await startServer({ operator });
    try {
      const user = await closed.login('a@b.pl');
      assert.equal((await user.me()).price.open, false);
      assert.equal((await user.post('/api/checkout', { terms: true })).status, 503);
    } finally {
      await closed.stop();
    }
  });

test('każda strona treningu jest na liście adresów, które obsługuje worker', () => {
  const routes = readFileSync('src/app/app.routes.ts', 'utf8');
  const training = routes.slice(routes.indexOf('const APP_ROUTES'), routes.indexOf('\n];'));
  const paths = [...training.matchAll(/path: '([^']+)'/g)].map((m) => m[1]);
  assert.ok(paths.length > 5);
  const config = readFileSync('wrangler.jsonc', 'utf8');
  for (const path of paths) assert.ok(config.includes(`"/${path.replace(':id', '*')}"`), path);
});

/** Całe logowanie przez Google. Zwraca odpowiedź po powrocie. */
async function google(claims = {}, { state, cookie } = {}) {
  const start = await s.call('/api/auth/google', { redirect: 'manual' });
  assert.equal(start.status, 302);
  const to = new URL(start.headers.get('location'));
  const saved = start.headers.get('set-cookie').split(';')[0];
  s.google.claims = {
    iss: 'https://accounts.google.com',
    aud: 'klient.apps.googleusercontent.com',
    exp: Date.now() / 1000 + 3600,
    nonce: to.searchParams.get('nonce'),
    email: 'Jan@Gmail.com',
    email_verified: true,
    ...claims,
  };
  const query = new URLSearchParams({ code: 'kod', state: state ?? to.searchParams.get('state') });
  const res = await s.call(`/api/auth/google/callback?${query}`, {
    headers: { Cookie: cookie ?? saved },
    redirect: 'manual',
  });
  const session = res.headers.getSetCookie().find((c) => c.startsWith('__Host-session='));
  return { start, to, res, session, location: res.headers.get('location') };
}

test('Google: loguje na to samo konto co hasło', async () => {
  const mail = await s.login('jan@gmail.com');
  await buy(mail);
  const { start, to, session, location } = await google();
  assert.equal(to.origin, 'https://accounts.google.com');
  assert.equal(to.searchParams.get('scope'), 'openid email');
  assert.equal(
    to.searchParams.get('redirect_uri'),
    'https://test.example/api/auth/google/callback',
  );
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax'])
    assert.match(start.headers.get('set-cookie'), new RegExp(flag));
  assert.equal(location, 'https://test.example/konto');
  const user = s.client();
  user.cookie = session.split(';')[0];
  const me = await user.me();
  assert.equal(me.user.email, 'jan@gmail.com');
  assert.equal(me.user.active, true);
  assert.equal((await s.rows('users')).length, 1);

  // Kod z Google bez pasującego sekretu tej przeglądarki jest bezużyteczny (PKCE).
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(s.google.last.code_verifier),
  );
  assert.equal(Buffer.from(digest).toString('base64url'), to.searchParams.get('code_challenge'));

  await google({ email: 'nowy@gmail.com' });
  const noPassword = await s.client().post('/api/auth/login', { email: 'nowy@gmail.com' });
  assert.equal(noPassword.status, 401, 'konto z Google bez hasła nie wpuszcza pustym hasłem');
});

test('Google: odrzuca cudze, stare i niepotwierdzone dane', async () => {
  const cases = [
    [{ aud: 'inna-aplikacja' }],
    [{ iss: 'https://evil.example' }],
    [{ nonce: 'inny' }],
    [{ exp: Date.now() / 1000 - 1 }],
    [{ exp: undefined }],
    [{}, { state: 'obcy' }],
    [{}, { cookie: '' }],
    [{ email_verified: false }, {}, 'adres'],
    [{ email: undefined }, {}, 'adres'],
    // Adres spoza Google mógł zmienić właściciela.
    [{ email: 'jan@firma.example' }, {}, 'adres'],
    [{ email: 'jan@gmail.com.evil.example' }, {}, 'adres'],
  ];
  for (const [claims, opts, reason = 'blad'] of cases) {
    const r = await google(claims, opts);
    assert.equal(r.session, undefined, JSON.stringify(claims));
    assert.equal(r.location, `https://test.example/konto#google=${reason}`);
  }
  s.google.down = true;
  assert.equal((await google()).session, undefined);
  assert.equal((await s.rows('users')).length, 0);
  s.google.down = false;
  assert.ok((await google({ email: 'jan@firma.example', hd: 'firma.example' })).session);
});

test('Google: bez kluczy przycisk i adres są wyłączone', async () => {
  assert.equal((await s.client().me()).google, true);
  const off = await startServer({ googleId: '' });
  try {
    assert.equal((await off.client().me()).google, false);
    assert.equal((await off.call('/api/auth/google', { redirect: 'manual' })).status, 404);
  } finally {
    await off.stop();
  }
});

test('dane znikają w terminach z polityki prywatności', async () => {
  await s.login('a@b.pl');
  const now = Date.UTC(2033, 5, 1);
  const add = (id, status, created, paid, user) =>
    s.db
      .prepare(
        `INSERT INTO orders (id, user_id, status, amount, created_at, paid_at)
         VALUES (?, ${user ? '(SELECT id FROM users)' : 'NULL'}, ?, 9900, ?, ?)`,
      )
      .bind(id, status, created, paid)
      .run();
  const DAY = 86_400_000;
  await add('porzucone', 'open', now - 31 * DAY, null, true);
  await add('swieze', 'open', now - 2 * DAY, null, true);
  await add('stare', 'paid', 1, Date.UTC(2026, 11, 31), false);
  await add('jeszcze', 'paid', 1, Date.UTC(2027, 0, 2), false);
  await add('z-kontem', 'paid', 1, Date.UTC(2026, 11, 31), true);
  await s.cron(now);
  const left = (await s.rows('orders')).map((o) => o.id).sort();
  assert.deepEqual(left, ['jeszcze', 'swieze', 'z-kontem']);
  assert.equal((await s.rows('sessions')).length, 0);
});
