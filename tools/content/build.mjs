// Zamienia src/content/**/*.md na dane dla aplikacji i przerywa, gdy treść ma błąd:
// nieznane źródło, martwy link wewnętrzny, zły opis dla wyszukiwarki.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const sources = JSON.parse(read('src/content/sources.json'));
const free = JSON.parse(read('public/assets/questions.json')).questions;
const bank = [...free, ...JSON.parse(read('server/questions-pro.json')).questions];
const TOPICS = ['nabor', 'miasta', 'testy', 'kariera', 'sluzba'];
const CTA = [
  'diagnostic',
  'knowledge-exam',
  'mini-verbal',
  'mini-figural',
  'mini-knowledge',
  'pair-preview',
];
// Nazwy rysunków z app-scene, żeby literówka zatrzymała build, a nie stronę.
const scenes = new Set(
  [...read('src/app/shared/ui/scenes.ts').matchAll(/^  (\w+): `/gm)].map((m) => m[1]),
);
const errors = [];
const links = [];

function inline(raw, page) {
  // Liczba i jednostka zostają w jednym wierszu.
  const text = raw
    .replace(/(\d) (zł|kg|m|min|procent)(?![\p{L}])/gu, '$1\u00a0$2')
    // Numer telefonu też.
    .replace(/\b(?:47 \d\d \d{3} \d\d|47 \d{3} \d\d \d\d|\d{3} \d{3} \d{3})\b/g, (tel) =>
      tel.replaceAll(' ', '\u00a0'),
    );
  const out = [];
  const re = /\*\*(.+?)\*\*|\[\^([\w-]+)\]|\[([^\]]+)\]\(([^)]+)\)/g;
  let at = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    if (m[1]) out.push({ t: m[1], b: true });
    else if (m[2]) {
      if (!sources[m[2]]) errors.push(`${page.file}: nieznane źródło „${m[2]}”`);
      if (!page.refs.includes(m[2])) page.refs.push(m[2]);
      // Przypis przykleja się do poprzedniego słowa.
      if (out.length && !out.at(-1).ref) out.at(-1).t = out.at(-1).t.trimEnd();
      out.push({ t: '', ref: page.refs.indexOf(m[2]) + 1 });
    } else {
      out.push({ t: m[3], href: m[4] });
      // Adres zewnętrzny też trafia na listę, bo linki w tekście otwiera router. Źródła idą do przypisów.
      if (!m[4].startsWith('#')) links.push([page.file, m[4]]);
    }
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ t: text.slice(at) });
  return out;
}

const anchor = (s) =>
  s
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function parse(dir, name) {
  const file = `src/content/${dir}/${name}`;
  const m = read(file).match(/^---\n([\s\S]+?)\n---\n([\s\S]+)$/);
  if (!m) throw new Error(`${file}: brak nagłówka ---`);
  const meta = Object.fromEntries(
    m[1]
      .split('\n')
      .map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]),
  );
  const page = { file, refs: [] };
  for (const key of ['slug', 'title', 'description', 'published', 'updated'])
    if (!meta[key]) errors.push(`${file}: brak pola ${key}`);
  if (meta.description?.length > 160 || meta.description?.length < 70)
    errors.push(`${file}: opis ma ${meta.description.length} znaków, powinien mieć 70–160`);
  if (meta.cta && !CTA.includes(meta.cta)) errors.push(`${file}: nieznane cta „${meta.cta}”`);

  if (dir === 'poradniki' && !TOPICS.includes(meta.topic))
    errors.push(`${file}: topic ma być jednym z: ${TOPICS.join(', ')}`);

  if (!scenes.has(meta.art)) errors.push(`${file}: nieznany rysunek art „${meta.art}”`);

  if (meta.published > meta.updated) errors.push(`${file}: published jest po updated`);

  const blocks = [];
  const last = () => blocks.at(-1);
  let paragraph = false;
  for (const line of m[2].split('\n')) {
    const rich = (s) => inline(s, page);
    let hit;
    if (!line.trim()) {
      paragraph = false;
      continue;
    }
    if ((hit = line.match(/^## (.+)/))) blocks.push({ k: 'h2', text: hit[1], id: anchor(hit[1]) });
    else if ((hit = line.match(/^### (.+)/))) blocks.push({ k: 'h3', text: hit[1] });
    else if ((hit = line.match(/^!\[(.+)\]\(rys:(\w+)\)/))) {
      if (!scenes.has(hit[2])) errors.push(`${file}: nieznany rysunek „${hit[2]}”`);
      blocks.push({ k: 'art', name: hit[2], alt: hit[1] });
    } else if ((hit = line.match(/^- (.+)/))) {
      if (last()?.k !== 'ul') blocks.push({ k: 'ul', items: [] });
      last().items.push(rich(hit[1]));
    } else if ((hit = line.match(/^\d+\. (.+)/))) {
      if (last()?.k !== 'ol') blocks.push({ k: 'ol', items: [] });
      last().items.push(rich(hit[1]));
    } else if (line.startsWith('|')) {
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((c) => rich(c.trim()));
      if (last()?.k !== 'table') blocks.push({ k: 'table', head: cells, rows: [] });
      else {
        if (cells.length !== last().head.length) errors.push(`${file}: nierówna tabela: ${line}`);
        last().rows.push(cells);
      }
    } else if ((hit = line.match(/^> (.+)/))) blocks.push({ k: 'note', text: rich(hit[1]) });
    else if ((hit = line.match(/^!\[pytanie\]\((.+)\)/))) {
      const q = free.find((x) => x.id === hit[1]);
      if (!q) errors.push(`${file}: nie ma darmowego pytania ${hit[1]}`);
      else blocks.push({ k: 'question', q });
    } else if ((hit = line.match(/^!\[pytania\]\((.+)\)/))) {
      const items = free
        .filter((q) => q.traits[0] === hit[1] && q.type === 'knowledge')
        .map((q) => ({
          text: q.text,
          options: q.options,
          correct: q.correctIndex,
          why: q.explanation,
        }));
      if (!items.length) errors.push(`${file}: brak darmowych pytań z tematu „${hit[1]}”`);
      blocks.push({ k: 'questions', items });
    } else if (paragraph) last().text.push(...rich(' ' + line));
    else {
      blocks.push({ k: 'p', text: rich(line) });
      paragraph = true;
      continue;
    }
    paragraph = false;
  }
  if (!page.refs.length && !meta.slug.startsWith('matryce')) errors.push(`${file}: brak źródeł`);
  // Pytania dochodzą z banku, więc liczymy też ich słowa.
  const asked = blocks.flatMap((b) =>
    b.k === 'questions' ? b.items.flatMap((q) => [q.text, ...q.options, q.why]) : [],
  );
  // Kreski tabel, znaczniki i przypisy to nie słowa.
  const words = [m[2].replace(/\[\^[^\]]+\]|\]\([^)]*\)/g, ' '), ...asked]
    .join(' ')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return {
    ...meta,
    path: `/${dir}/${meta.slug}`,
    minutes: Math.max(1, Math.round(words / 180)),
    blocks,
    sources: page.refs.map((r) => sources[r]),
  };
}

const load = (dir) =>
  readdirSync(new URL(`src/content/${dir}/`, root))
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => parse(dir, f));

const guides = load('poradniki');
const units = load('jednostki');
const paths = new Set([...guides, ...units].map((a) => a.path));
const tools = [
  '/jednostki',
  '/o-nas',
  '/nabor-do-policji-wojewodztwa',
  '/kalkulator-punktow-policja',
  '/quiz-stanowiska-w-policji',
  '/rekrutacja',
  '/rozmowa',
  '/testy',
  '/trening-zdarzenia',
  '/trening-wzrokowy',
];
for (const [file, href] of links)
  if (!paths.has(href) && !tools.includes(href)) errors.push(`${file}: martwy link ${href}`);
if (paths.size !== guides.length + units.length) errors.push('Powtórzony slug');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const count = (f) => bank.filter(f).length;
const stats = {
  all: bank.length,
  free: count((q) => q.tier === 'free'),
  // Bez testu wiedzy, bo to osobny etap naboru.
  psych: count((q) => q.type !== 'knowledge'),
  knowledge: count((q) => q.type === 'knowledge'),
  knowledgeFree: count((q) => q.type === 'knowledge' && q.tier === 'free'),
  figural: count((q) => q.type === 'figural'),
  figuralFree: count((q) => q.type === 'figural' && q.tier === 'free'),
};
stats.categories = Object.fromEntries(
  Object.entries(Object.groupBy(bank, (q) => q.category)).map(([category, list]) => [
    category,
    {
      free: list.filter((q) => q.tier === 'free').length,
      pro: list.filter((q) => q.tier === 'pro').length,
      pairs: new Set(list.flatMap((q) => q.pairId ?? [])).size,
    },
  ]),
);
stats.topics = {};
for (const q of bank)
  if (q.type === 'knowledge') stats.topics[q.traits[0]] = (stats.topics[q.traits[0]] ?? 0) + 1;
writeFileSync(new URL('src/content/stats.json', root), JSON.stringify(stats));
// Darmowy próbny test musi mieć pełne 40 pytań.
if (stats.knowledgeFree < 40)
  throw new Error(`Darmowych pytań z wiedzy jest ${stats.knowledgeFree}, a potrzeba 40`);
// Bez zatrzymywania, bo `npm run og` sam korzysta z tego skryptu.
const drawn = JSON.parse(read('tools/og/index.json'));
const stale = [...guides, ...units].filter(
  (a) =>
    drawn[a.slug] !== `${a.art}: ${a.title}` ||
    !existsSync(new URL(`public/og/${a.slug}.png`, root)),
);
if (stale.length)
  console.warn(
    `Nieaktualne obrazki do linków (npm run og): ${stale.map((a) => a.slug).join(', ')}`,
  );
const demo = bank.find((q) => q.id === 'grafika-001');
writeFileSync(new URL('src/content/content.json', root), JSON.stringify({ guides, units, demo }));
// Strona ładuje spis i jeden otwarty tekst, a nie całą treść naraz.
const gen = new URL('src/content/gen/', root);
mkdirSync(gen, { recursive: true });
const made = new Set(['index.json', 'bodies.ts']);
const brief = ({ blocks: _blocks, sources: _sources, ...meta }) => meta;
writeFileSync(
  new URL('index.json', gen),
  JSON.stringify({ guides: guides.map(brief), units: units.map(brief), demo }),
);
const loaders = [...guides, ...units].map((a) => {
  const file = `${a.path.slice(1).replace('/', '-')}.json`;
  const body = { blocks: a.blocks, sources: a.sources };
  made.add(file);
  writeFileSync(new URL(file, gen), JSON.stringify(body));
  return `  '${a.path}': () => import('./${file}'),`;
});
writeFileSync(
  new URL('bodies.ts', gen),
  `// Plik tworzy tools/content/build.mjs.\nexport const BODIES: Record<string, () => Promise<{ default: unknown }>> = {\n${loaders.join('\n')}\n};\n`,
);
// Teksty usuniętych poradników. Reszta zostaje, żeby testy i budowanie mogły działać naraz.
for (const f of readdirSync(gen)) if (!made.has(f)) rmSync(new URL(f, gen), { force: true });
console.log(`Treść: ${guides.length} poradników, ${units.length} jednostek`);
