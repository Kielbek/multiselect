// Po buildzie: wstawia adres strony, tworzy mapę witryny, robots.txt i 404.html.
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = 'dist/multiselect-trainer/browser';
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
        .replace(/<link rel="canonical"[^>]*>/g, '')
        .replace(/<meta property="og:(url|image)"[^>]*>/g, '')
        .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, '');
  writeFileSync(join(out, f), html);
}
if (existsSync(join(out, '404/index.html')))
  copyFileSync(join(out, '404/index.html'), join(out, '404.html'));

const APP = ['pulpit', 'trening', 'sesja', 'powtorki', 'raport', 'rozmowa', 'baza'];
const robots = ['User-agent: *', 'Allow: /'];
if (site) {
  const { guides, units } = JSON.parse(readFileSync('src/content/content.json', 'utf8'));
  const updated = new Map([...guides, ...units].map((a) => [a.path, a.updated]));
  const pages = files
    .filter((f) => f.endsWith('index.html') && !f.startsWith('404'))
    .map((f) => '/' + f.replaceAll('\\', '/').replace(/\/?index\.html$/, ''))
    .filter((p) => !APP.includes(p.split('/')[1]))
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
