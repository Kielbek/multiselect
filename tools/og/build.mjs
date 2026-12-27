// Obrazki do udostępniania linków: tytuł artykułu i jego ilustracja, 1200 na 630.
// Uruchom `npm run og` po dodaniu artykułu, zmianie tytułu albo rysunku i zatwierdź pliki z public/og.
// Wymaga Playwright z przeglądarką Chromium (globalnie), dlatego nie jest częścią `npm run build`.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { SCENES } from '../../src/app/shared/ui/scenes.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url);
const read = (p, enc = 'utf8') => readFileSync(new URL(p, root), enc);
const out = new URL('public/og/', root);
const { guides, units } = JSON.parse(read('src/content/content.json'));
/** Narzędzia: slug to adres strony, obrazek podaje trasa w app.routes.ts. */
const tools = [
  {
    slug: 'quiz-stanowiska-w-policji',
    title: 'Które stanowisko w Policji do Ciebie pasuje?',
    art: 'sciezki',
  },
  {
    slug: 'nabor-do-policji-wojewodztwa',
    title: 'Nabór do Policji w Twojej okolicy',
    art: 'dzielnica',
  },
  { slug: 'kalkulator-punktow-policja', title: 'Kalkulator punktów do Policji', art: 'punkty' },
];
const pages = [...guides, ...units, ...tools];

const fonts = 'node_modules/@fontsource-variable/public-sans/files/';
const face = (file, range) =>
  `@font-face{font-family:A;font-weight:100 900;unicode-range:${range};src:url(data:font/woff2;base64,${read(fonts + file, 'base64')})}`;
const tones = [...read('src/styles.css').matchAll(/^\.tone-(\w+) \{([^}]*)\}/gm)]
  .map(([, name, vars]) => `.${name}{${vars}}`)
  .join('');
const toneOf = (art) =>
  read('src/app/shared/ui/scene.component.ts').match(
    new RegExp(`(\\w+):\\s*'[^']*\\b${art}\\b[^']*'`),
  )[1];
const css = `${face('public-sans-latin-wght-normal.woff2', 'U+0000-00FF,U+2000-206F')}${face('public-sans-latin-ext-wght-normal.woff2', 'U+0100-02FF')}${tones}
body{margin:0;width:1200px;height:630px;display:flex;font-family:A;color:#14243a;background:#fff}
main{width:600px;box-sizing:border-box;padding:64px 40px 60px 64px;display:flex;flex-direction:column;justify-content:space-between}
h1{margin:0;font-weight:700;line-height:1.1;letter-spacing:-.025em;text-wrap:balance}
.brand{display:flex;align-items:center;gap:18px}
.brand svg{width:360px;height:auto}aside{width:600px;background:var(--i-bg)}aside svg{display:block;width:100%;height:100%}aside text{font-weight:700}`;
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const { slug, title, art } of pages) {
  await page.setContent(
    `<style>${css}</style><main><h1>${escape(title)}</h1><div class="brand">${read('public/logo.svg')}</div></main><aside class="${toneOf(art)}"><svg viewBox="0 0 160 120">${SCENES[art]}</svg></aside>`,
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    const h1 = document.querySelector('h1');
    // Największy rozmiar, przy którym tytuł mieści się nad logo i żadne słowo nie wystaje.
    for (let size = 72; size > 30; size -= 2) {
      h1.style.fontSize = `${size}px`;
      if (h1.offsetHeight <= 400 && h1.scrollWidth <= h1.clientWidth) break;
    }
  });
  await page.screenshot({ path: new URL(`${slug}.png`, out).pathname });
}
await page.setContent(
  `<style>body{margin:0;background:#e6eef7;color:#0b2341;font-family:A}${css.slice(0,css.indexOf('body{'))}main{padding:105px 0 0 76px;width:575px}svg{width:370px;height:auto}h1{font-size:72px;letter-spacing:-.05em;line-height:1.04;margin-top:64px}img{position:absolute;right:15px;bottom:0;width:570px}</style>
  <main>${read('public/logo.svg')}<h1>Przygotuj się do testów do Policji</h1></main><img src="data:image/webp;base64,${read('public/assets/patrol.webp','base64')}">`,
);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({path:new URL('public/og.png',root).pathname});
await browser.close();
const names = new Set(pages.map((p) => `${p.slug}.png`));
for (const f of readdirSync(out)) if (!names.has(f)) rmSync(new URL(f, out));
// Build porównuje tę listę z artykułami, żeby obrazek nie został ze starym tytułem.
writeFileSync(
  new URL('index.json', import.meta.url),
  JSON.stringify(Object.fromEntries(pages.map((p) => [p.slug, `${p.art}: ${p.title}`])), null, 2) +
    '\n',
);
console.log(`Obrazki: ${pages.length}`);
