// Testy API w prawdziwym środowisku Workers (workerd) z bazą D1. Stripe i Resend są podstawione.
import assert from 'node:assert/strict';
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

test('logowanie: link działa raz, a w bazie nie ma jawnych tokenów', async () => {
  const user = s.client();
  assert.equal((await user.post('/api/auth/request', { email: ' Jan@Example.com ' })).status, 200);
  const token = s.lastToken();
  assert.equal(s.mails.at(-1).to, 'jan@example.com');
  const res = await user.post('/api/auth/verify', { token });
  const cookie = res.headers.get('set-cookie');
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', '__Host-'])
    assert.match(cookie, new RegExp(flag));
  assert.equal((await user.me()).user.email, 'jan@example.com');
  assert.equal((await s.client().post('/api/auth/verify', { token })).status, 400);
  const dump = JSON.stringify([await s.rows('sessions'), await s.rows('login_tokens')]);
  assert.ok(!dump.includes(token) && !dump.includes(user.cookie.split('=')[1]));

  await user.post('/api/auth/logout');
  const old = s.client();
  old.cookie = cookie.split(';')[0];
  assert.equal((await old.me()).user, null, 'stare ciasteczko nie działa po wylogowaniu');
});

test('wygasły link nie loguje', async () => {
  await s.client().post('/api/auth/request', { email: 'a@b.pl' });
  await s.exec('UPDATE login_tokens SET expires_at = 1');
  assert.equal((await s.client().post('/api/auth/verify', { token: s.lastToken() })).status, 400);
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

test('bez danych sprzedawcy sprzedaż jest zamknięta', async () => {
  const closed = await startServer({ operator: null });
  try {
    const user = await closed.login('a@b.pl');
    assert.equal((await user.me()).price.open, false);
    assert.equal((await user.post('/api/checkout', { terms: true })).status, 503);
  } finally {
    await closed.stop();
  }
});
