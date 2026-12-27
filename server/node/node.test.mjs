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
