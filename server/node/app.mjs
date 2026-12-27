import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import http from 'node:http';
import { extname, join, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fillOwner } from '../owner.ts';
import worker from '../worker.ts';
export { openDatabase } from './d1.mjs';
export { fillOwner, worker };

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json',
};
const MAX_BODY = 1_000_000;
const HOUR = 3_600_000;

/** Plik `_headers`: adres bez wcięcia, a pod nim nagłówki. */
function headerRules(text) {
  const rules = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) rules.push({ path: line.trim(), headers: {} });
    else {
      const [name, ...value] = line.split(':');
      rules.at(-1).headers[name.trim()] = value.join(':').trim();
    }
  }
  return (path) =>
    Object.assign(
      {},
      ...rules
        .filter((r) =>
          r.path.endsWith('*') ? path.startsWith(r.path.slice(0, -1)) : r.path === path,
        )
        .map((r) => r.headers),
    );
}

/** Lista plików powstaje raz przy starcie, więc adres spoza niej niczego nie otworzy. */
function loadSite(dir, env) {
  const rules = existsSync(join(dir, '_headers'))
    ? headerRules(readFileSync(join(dir, '_headers'), 'utf8'))
    : () => ({});
  const files = new Map();
  for (const name of readdirSync(dir, { recursive: true })) {
    const file = join(dir, name);
    if (name === '_headers' || !statSync(file).isFile()) continue;
    const url = '/' + name.split(sep).join('/');
    const path = url.replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/';
    const raw = readFileSync(file);
    // Tylko strony. Pliki z odciskiem w nazwie muszą zostać takie same.
    const page = name.endsWith('.html') && raw.includes('__DANE_');
    const body = page ? Buffer.from(fillOwner(raw.toString('utf8'), env)) : raw;
    const forever = /-[\w-]{8}\.(js|css|woff2)$/.test(url);
    files.set(path, {
      file,
      body: page ? body : null,
      headers: {
        'Content-Type': TYPES[extname(name)] ?? 'application/octet-stream',
        'Content-Length': body.length,
        ETag: `"${createHash('sha256').update(body).digest('hex').slice(0, 24)}"`,
        'Cache-Control': forever
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=0, must-revalidate',
        ...rules(path),
      },
    });
  }
  return files;
}

/**
 * Serwer strony i API dla zwykłego Node. Robi to, co Cloudflare robi wokół workera.
 * `shell` to adresy bez gotowego HTML-a (run_worker_first z wrangler.jsonc).
 */
export function createApp({ env, dir, shell }) {
  const files = loadSite(dir, env);
  const isShell = (path) =>
    shell.some((r) => (r.endsWith('/*') ? path.startsWith(r.slice(0, -1)) : r === path));

  const sendFile = (req, res, item, status = 200) => {
    if (status === 200 && req.headers['if-none-match'] === item.headers.ETag) {
      const { 'Content-Length': _, ...headers } = item.headers;
      return res.writeHead(304, headers).end();
    }
    res.writeHead(status, item.headers);
    if (req.method === 'HEAD') return res.end();
    if (item.body) return res.end(item.body);
    createReadStream(item.file)
      .on('error', () => res.destroy())
      .pipe(res);
  };

  const api = async (req, res) => {
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers))
      headers.set(name, Array.isArray(value) ? value.join(', ') : value);
    // Adres klienta tylko od Caddy. Nagłówek przysłany przez klienta ominąłby limity prób.
    const ip = String(req.headers['x-forwarded-for'] ?? '')
      .split(',')
      .at(-1)
      .trim();
    headers.set('CF-Connecting-IP', ip || req.socket.remoteAddress || 'local');

    let body;
    if (!['GET', 'HEAD'].includes(req.method)) {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY) return res.writeHead(413, { Connection: 'close' }).end();
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
    }
    const out = await worker.fetch(
      new Request(new URL(env.SITE_URL).origin + req.url, { method: req.method, headers, body }),
      env,
    );
    const outHeaders = {};
    for (const [name, value] of out.headers) if (name !== 'set-cookie') outHeaders[name] = value;
    const cookies = out.headers.getSetCookie();
    if (cookies.length) outHeaders['set-cookie'] = cookies;
    res.writeHead(out.status, outHeaders);
    if (!out.body || req.method === 'HEAD') return res.end();
    Readable.fromWeb(out.body)
      .on('error', () => res.destroy())
      .pipe(res);
  };

  const handle = async (req, res) => {
    let path;
    try {
      path = decodeURIComponent(req.url.split('?')[0]);
    } catch {
      return res.writeHead(400).end();
    }
    if (path === '/api/health') {
      await env.DB.prepare('SELECT 1').first();
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"ok":true}');
    }
    if (path.startsWith('/api/')) return api(req, res);
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    const item = files.get(path);
    if (item) return sendFile(req, res, item);
    // Jeden adres dla każdej strony: bez ukośnika i bez .html.
    const clean = path.replace(/\/index\.html$|\.html$|\/+$/, '') || '/';
    if (clean !== path && (files.has(clean) || isShell(clean))) {
      const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      return res.writeHead(308, { Location: encodeURI(clean) + query }).end();
    }
    if (isShell(path)) return sendFile(req, res, files.get('/index.csr'));
    return sendFile(req, res, files.get('/404'), 404);
  };

  return http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      console.error(e);
      if (res.headersSent) res.destroy();
      else res.writeHead(500).end();
    });
  });
}

/** Zadania co godzinę. Sprawdza co minutę, więc restart o pełnej godzinie niczego nie gubi. */
export function runHourly(env, afterJobs, now = Date.now()) {
  if (!env.DB.claimHour(Math.floor(now / HOUR))) return Promise.resolve(false);
  return worker
    .scheduled({ scheduledTime: Math.floor(now / HOUR) * HOUR }, env)
    .catch((e) => console.error('zadania', e))
    .then(afterJobs)
    .then(() => true);
}
