import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, beforeEach, test } from 'node:test';
import { startServer } from '../harness.mjs';

let s;
before(async () => (s = await startServer({ node: true })));
beforeEach(() => s.reset());
after(() => s.stop());
const get = (path, init) => s.call(path, { redirect: 'manual', ...init });

test('strona: pliki, powłoka, 404 i jeden adres', async () => {
  assert.equal(await (await get('/')).text(), 'index.html');
  assert.equal(await (await get('/poradniki')).text(), 'poradniki/index.html');
  for (const path of ['/konto', '/raport/abc', '/konto?platnosc=ok'])
    assert.equal(await (await get(path)).text(), 'index.csr.html', path);
  const missing = await get('/nie-ma');
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), '404.html');
  for (const [from, to] of [
    ['/poradniki/?a=1', '/poradniki?a=1'],
    ['/poradniki/index.html', '/poradniki'],
    ['/index.html', '/'],
    ['/konto/', '/konto'],
  ]) {
    const res = await get(from);
    assert.equal(res.status, 308, from);
    assert.equal(res.headers.get('location'), to);
  }
  assert.equal((await get('/', { method: 'POST' })).status, 405);
  assert.equal(await (await get('/', { method: 'HEAD' })).text(), '');
});

test('dane właściciela trafiają z konfiguracji do strony', async () => {
  const page = await (await get('/kontakt')).text();
  assert.match(page, /data-dane="tak"/);
  assert.match(page, /"email":"biuro@test\.example"/);
  assert.match(page, /\|Test sp\. z o\.o\.\|biuro@test\.example\|\+48 600 000 000$/);

  const { fillOwner } = s.app;
  const sample = '__DANE_STAN__ __DANE_JSON__ __DANE_OPERATOR__';
  const env = { OPERATOR: `A & "B" $& </script><b>`, CONTACT_EMAIL: 'a@b.pl' };
  const safe = fillOwner(sample, env);
  assert.ok(!safe.includes('<'), safe);
  assert.ok(safe.endsWith('A &#38; &#34;B&#34; $&#38; &#60;/script&#62;&#60;b&#62;'), safe);
  assert.equal(
    fillOwner('__DANE_JEST_TELEFON__ __DANE_TELEFON__', env),
    'nie –',
    'nigdy pusty tekst',
  );
  for (const bad of [{}, { OPERATOR: 'A' }, { OPERATOR: 'A', CONTACT_EMAIL: 'bez-malpy' }])
    assert.match(fillOwner(sample, bad), /^nie /);
});

test('strona: nagłówki i pamięć podręczna', async () => {
  const home = await get('/');
  assert.equal(home.headers.get('x-test'), 'tak');
  assert.match(home.headers.get('cache-control'), /must-revalidate/);
  assert.match((await get('/chunk-Ab3_d-9Z.js')).headers.get('cache-control'), /immutable/);
  assert.equal((await get('/sw.js')).headers.get('cache-control'), 'no-cache');
  const again = await get('/', { headers: { 'If-None-Match': home.headers.get('etag') } });
  assert.equal(again.status, 304);
});

test('nie wydaje plików spoza strony', async () => {
  for (const path of ['/%2e%2e%2ftajne.txt', '/..%2ftajne.txt', '/%2e%2e/baza.db', '/_headers'])
    assert.equal((await get(path)).status, 404, path);
  assert.equal((await get('/%zz')).status, 400);
});

test('limit prób liczy adres od Caddy, a nie nagłówek od klienta', async () => {
  const login = (i) =>
    s
      .client()
      .post(
        '/api/auth/login',
        { email: `osoba${i}@b.pl`, password: 'zgaduję hasło' },
        { 'CF-Connecting-IP': `9.9.9.${i}`, 'X-Forwarded-For': `8.8.8.${i}, 1.2.3.4` },
      );
  const all = await Promise.all(Array.from({ length: 32 }, (_, i) => login(i)));
  assert.equal(all.filter((r) => r.status === 429).length, 2);
});

test('limit prób liczy całą sieć IPv6, a nie pojedynczy adres', async () => {
  const login = (ip, i) =>
    s
      .client()
      .post(
        '/api/auth/login',
        { email: `osoba${i}@b.pl`, password: 'zgaduję hasło' },
        { 'X-Forwarded-For': ip },
      );
  const same = await Promise.all(
    Array.from({ length: 31 }, (_, i) =>
      login(i % 2 ? `2001:db8::${i}` : `2001:0db8:0:0:${i + 1}::1`, i),
    ),
  );
  assert.equal(same.filter((r) => r.status === 429).length, 1);
  assert.equal((await login('2001:db8:0:1::1', 99)).status, 401, 'inna sieć');
});

test('zły link do hasła nie uruchamia kosztownego liczenia skrótu', async () => {
  const { subtle } = crypto;
  const real = subtle.deriveBits;
  let calls = 0;
  subtle.deriveBits = function (...args) {
    calls++;
    return real.apply(this, args);
  };
  try {
    const res = await s
      .client()
      .post('/api/auth/password', { token: 'zmyslony', password: 'dobre-dlugie-haslo' });
    assert.equal(res.status, 400);
    assert.equal(calls, 0);
  } finally {
    delete subtle.deriveBits;
  }
});

test('liczba zapytań do bazy nie rośnie z liczbą zamówień i osób', async () => {
  const c = await s.login('a@b.pl');
  const { env, runHourly } = s.app;
  const real = env.DB.prepare;
  const count = async (work) => {
    let n = 0;
    env.DB.prepare = (sql) => (n++, real(sql));
    try {
      await work();
    } finally {
      env.DB.prepare = real;
    }
    return n;
  };
  const add = async (sql) => real(sql).run();
  const now = Date.UTC(2027, 0, 4, 12);
  const me = await count(() => c.me());
  await add(`INSERT INTO reminders SELECT id, 'daily', 7, NULL, '2027-02-01', NULL, id FROM users`);
  const cron = await count(() => runHourly(env, () => {}, now));

  await add(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 60)
    INSERT INTO orders (id, user_id, status, amount, created_at, paid_at)
    SELECT 'z' || i, (SELECT id FROM users), 'paid', 9900, i, i FROM n`);
  await add(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 60)
    INSERT INTO users (id, email, created_at) SELECT 'u' || i, i || '@b.pl', i FROM n`);
  await add(`INSERT INTO reminders SELECT id, 'daily', 7, NULL, '2027-02-01', NULL, 't' || id
    FROM users WHERE id LIKE 'u%'`);
  assert.equal(await count(() => c.me()), me);
  assert.equal(await count(() => runHourly(env, () => {}, now + 3_600_000)), cron);
  assert.ok(me <= 3, `konto: ${me}`);
});

test('za duże żądanie', async () => {
  const res = await s.client().post('/api/progress', { data: 'x'.repeat(1_100_000) });
  assert.equal(res.status, 413);
});

test('zadania raz na godzinę, kopia bazy i ponowny start', async () => {
  await s.login('a@b.pl');
  const { env, dir, runHourly, open } = s.app;
  const copy = join(dir, 'kopia.db');
  const now = Date.UTC(2027, 0, 5, 10, 59);
  const run = (time) => runHourly(env, () => env.DB.backup(copy), time);
  assert.equal(await run(now), true);
  assert.equal(await run(now + 30_000), false);
  assert.equal(await run(now + 60_000), true, 'następna godzina');
  assert.ok(statSync(copy).size > 0);
  const saved = new DatabaseSync(copy, { readOnly: true });
  assert.equal(saved.prepare('SELECT email FROM users').get().email, 'a@b.pl');
  saved.close();
  // Druga próba migracji na gotowej bazie niczego nie psuje.
  const again = open();
  assert.equal((await again.prepare('SELECT COUNT(*) AS n FROM users').first()).n, 1);
  again.close();
  assert.equal((await get('/api/health')).status, 200);
});
