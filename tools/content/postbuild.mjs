// Po buildzie: wstawia adres strony, tworzy mapę witryny, robots.txt i 404.html.
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const out = 'dist/kursdopolicji/browser';
const TOKEN = 'https://site-url.invalid';
const site = process.env.SITE_URL?.replace(/\/+$/, '');
if (site && !/^https?:\/\/[^/]+$/.test(site))
  throw new Error('SITE_URL ma mieć postać https://domena.pl');

const files = readdirSync(out, { recursive: true }).map(String);
for (const f of files.filter((f) => f.endsWith('.html'))) {
  let html = readFileSync(join(out, f), 'utf8');
  html = site
    ? html.replaceAll(TOKEN, site)
    : html
        .replace(/<link data-seo="canonical"[^>]*>/g, '')
        .replace(/<meta property="og:(url|image)"[^>]*>/g, '')
        .replace(/<script data-seo="ld"[^>]*>[\s\S]*?<\/script>/g, '');
  writeFileSync(join(out, f), html);
}
if (existsSync(join(out, '404/index.html')))
  copyFileSync(join(out, '404/index.html'), join(out, '404.html'));

// Czcionka ma tylko polskie znaki i wybrane symbole (tools/fonts/build.py).
const css = readFileSync('src/styles.css', 'utf8');
const ranges = [...css.matchAll(/unicode-range:([^;]+);/g)].flatMap((m) =>
  [...m[1].matchAll(/U\+([\dA-F]+)(?:-([\dA-F]+))?/g)].map((r) => [
    parseInt(r[1], 16),
    parseInt(r[2] ?? r[1], 16),
  ]),
);
const missing = new Set();
for (const f of files.filter((f) => f.endsWith('.html') || f.endsWith('questions.json')))
  for (const c of readFileSync(join(out, f), 'utf8').replace(/<(script|style)[\s\S]*?<\/\1>/g, ''))
    if (!ranges.some(([a, b]) => c.codePointAt(0) >= a && c.codePointAt(0) <= b)) missing.add(c);
if (missing.size)
  console.warn(`Znaki spoza czcionki, dodaj je w tools/fonts/build.py: ${[...missing].join(' ')}`);

// Przeglądarka uruchomi tylko te skrypty wpisane w stronę, które są tu teraz.
const inline = new Set();
for (const f of files.filter((f) => f.endsWith('.html')))
  for (const [, attrs, code] of readFileSync(join(out, f), 'utf8').matchAll(
    /<script([^>]*)>([\s\S]*?)<\/script>/g,
  ))
    if (code && !/\ssrc=|json/.test(attrs))
      inline.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
const rules = readFileSync(join(out, '_headers'), 'utf8');
if (!rules.includes('__SKRYPTY__')) throw new Error('_headers: brak miejsca na skróty skryptów');
writeFileSync(join(out, '_headers'), rules.replace('__SKRYPTY__', [...inline].join(' ')));

const robots = ['User-agent: *', 'Allow: /'];
if (site) {
  const { guides, units } = JSON.parse(readFileSync('src/content/content.json', 'utf8'));
  const updated = new Map([...guides, ...units].map((a) => [a.path, a.updated]));
  const pages = files
    .filter((f) => f.endsWith('index.html'))
    .filter((f) => !readFileSync(join(out, f), 'utf8').includes('content="noindex"'))
    .map((f) => '/' + f.replaceAll('\\', '/').replace(/\/?index\.html$/, ''))
    .sort();
  const xml = pages.map((p) => {
    const mod = updated.get(p);
    return `<url><loc>${site}${p}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`;
  });
  writeFileSync(
    join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xml.join('\n')}\n</urlset>\n`,
  );
  robots.push(`Sitemap: ${site}/sitemap.xml`);
  console.log(`SEO: ${pages.length} stron w mapie witryny dla ${site}`);
} else
  console.warn(
    'SEO: brak SITE_URL, więc pomijam mapę witryny i adresy kanoniczne. Przed publikacją: SITE_URL=https://domena.pl npm run build',
  );
writeFileSync(join(out, 'robots.txt'), robots.join('\n') + '\n');

// Service worker: lista plików do pracy bez internetu i wersja z ich treści.
const offline = files
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) =>
    /^([^/]+\.(js|css)|media\/.+|icons\/192\.png|index\.csr\.html|favicon\.svg|logo(-dark)?\.svg|manifest\.webmanifest|assets\/questions\.json)$/.test(
      f,
    ),
  )
  .filter((f) => f !== 'sw.js')
  .sort();
const hash = createHash('sha256');
for (const f of offline) hash.update(f).update(readFileSync(join(out, f)));
writeFileSync(
  join(out, 'sw.js'),
  readFileSync('tools/pwa/sw.js', 'utf8')
    .replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace('__FILES__', JSON.stringify(offline.map((f) => `/${f}`))),
);
console.log(`Offline: ${offline.length} plików`);
