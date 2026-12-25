/**
 * Składa public/assets/questions.json (FREE) i server/questions-pro.json (PRO).
 *   npm run bank -- --figural 400 --logic 200 --seed 7
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { core } from './core.mjs';
import { figural } from './figural.mjs';
import { logic } from './logic.mjs';
import { createRandom } from './random.mjs';
import { reasoning } from './reasoning.mjs';

const { values } = parseArgs({
  options: {
    figural: { type: 'string', default: '200' },
    logic: { type: 'string', default: '126' },
    reasoning: { type: 'string', default: '100' },
    seed: { type: 'string', default: '2026' },
  },
});
const r = createRandom(Number(values.seed));
const read = (name) =>
  readFileSync(new URL(name, import.meta.url), 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
const pad = (n) => String(n).padStart(2, '0');
const out = [...core];

let category = '';
let pair = 25;
for (const line of read('statements.txt')) {
  if (line.startsWith('[')) {
    category = line.slice(1, -1);
    continue;
  }
  const [code, a, b, topic] = line.split('|');
  if (!/^[so][yl][+-]$/.test(code) || !topic) throw new Error(`Zły wiersz: ${line}`);
  const same = code[0] === 's';
  const keyed = code[2] === '+' ? 1 : -1;
  const pairId = `para-${pad(++pair)}`;
  const explanation = same
    ? `Temat pary: ${topic}. Oba zdania mówią o tym samym innymi słowami, więc odpowiedzi powinny być podobne. Oprzyj je na konkretnych sytuacjach.`
    : `Temat pary: ${topic}. Zdania opisują przeciwne postawy, więc zgoda z jednym powinna oznaczać niezgodę z drugim. Wybierz to, co u Ciebie przeważa.`;
  [a, b].forEach((text, i) =>
    out.push({
      id: `${pairId}-${'ab'[i]}`,
      type: code[1] === 'y' ? 'yn' : 'likert',
      category,
      traits: [topic],
      tier: 'pro',
      text,
      keyed: i && !same ? -keyed : keyed,
      pairId,
      consistencyRule: same ? 'same' : 'opposite',
      explanation,
    }),
  );
}

let single = 16;
for (const line of read('singles.txt')) {
  const [cat, type, kind, text, topic] = line.split('|');
  const ideal = kind === 'i';
  out.push({
    id: `opis-${pad(++single)}`,
    type: type === 'y' ? 'yn' : 'likert',
    category: cat,
    traits: ideal ? [topic, 'aprobata społeczna'] : [topic],
    tier: 'pro',
    text,
    keyed: 1,
    ...(ideal ? { desirability: true } : {}),
    explanation: ideal
      ? 'To zdanie nie dopuszcza żadnych wyjątków, dlatego mało kto może je szczerze potwierdzić. Przeczytaj je dosłownie i odpowiedz zgodnie z prawdą.'
      : `Temat: ${topic}. To zdanie opisuje zwykłe ludzkie doświadczenie. Odpowiedz tak, jak odpowiesz na to samo pytanie w rozmowie.`,
  });
}

let word = 20;
for (const line of read('verbal.txt')) {
  if (line.startsWith('[')) {
    category = line.slice(1, -1);
    continue;
  }
  const [term, ok, ...bad] = line.split('|');
  if (bad.length !== 3) throw new Error(`Zły wiersz: ${line}`);
  const options = r.shuffle([ok, ...bad]);
  out.push({
    id: `jezyk-${pad(++word)}`,
    type: 'verbal_syn_ant',
    category: 'verbal',
    traits: [category === 'synonim' ? 'synonimy' : 'antonimy'],
    tier: 'pro',
    text: `Wskaż ${category} słowa „${term}”.`,
    options,
    correctIndex: options.indexOf(ok),
    explanation:
      category === 'synonim'
        ? `„${term}” znaczy tyle co „${ok}”.`
        : `Przeciwieństwem słowa „${term}” jest „${ok}”.`,
    timeLimitSec: 20,
  });
}

out.push(...logic(r, Number(values.logic), 15, new Set(out.map((q) => q.text))));
out.push(...figural(r, Number(values.figural), 10));

// Osobne losowanie, żeby nowe pytania z wiedzy nie zmieniały wylosowanych zadań powyżej.
const rk = createRandom(Number(values.seed) + 1);
let topic = '';
let act = '';
for (const line of read('knowledge.txt')) {
  if (line.startsWith('[')) {
    [topic, act] = line.slice(1, -1).split('|');
    continue;
  }
  const free = line.startsWith('*');
  const [text, ok, a, b, c, why, basis, ...rest] = line.slice(free ? 1 : 0).split('|');
  if (!basis || rest.length) throw new Error(`Zły wiersz: ${line}`);
  const options = rk.shuffle([ok, a, b, c]);
  out.push({
    // Id z treści, żeby dopisanie pytania w środku pliku nie pomieszało zapisanych powtórek.
    id: `wiedza-${createHash('sha256').update(text).digest('hex').slice(0, 8)}`,
    type: 'knowledge',
    category: 'knowledge',
    traits: [topic],
    tier: free ? 'free' : 'pro',
    text,
    options,
    correctIndex: options.indexOf(ok),
    explanation: `${why} Podstawa: ${basis.startsWith('=') ? basis.slice(1) : `${basis} ${act}`}.`,
  });
}

// Też osobne losowanie i id od końca, żeby starsze zadania zostały takie same.
const rw = createRandom(Number(values.seed) + 2);
const last = (prefix) =>
  Math.max(...out.filter((q) => q.id.startsWith(prefix)).map((q) => Number(q.id.split('-')[1])));
const WORDS = {
  analogie: ([a, b, c, ...x]) => ({
    text: `Dobierz słowo na tej samej zasadzie: ${a} – ${b}, ${c} – …`,
    options: x.slice(0, 4),
    why: x[4],
    size: 8,
    tag: 'analogie',
    time: 30,
  }),
  niepasujące: (x) => ({
    text: `Które słowo lub liczba nie pasuje do pozostałych: ${rw.shuffle(x.slice(0, 4)).join(', ')}?`,
    options: x.slice(0, 4),
    why: x[4],
    size: 5,
    tag: 'słowo niepasujące',
    time: 25,
  }),
  zwroty: ([phrase, ...x]) => ({
    text: `Co znaczy zwrot „${phrase}”?`,
    options: x,
    why: `„${phrase}” znaczy tyle co „${x[0]}”.`,
    size: 5,
    tag: 'zwroty',
    time: 20,
  }),
  czytanie: ([passage, ...x]) => ({
    text: `${passage} Co na pewno z tego wynika?`,
    options: x.slice(0, 4),
    why: x[4],
    size: 6,
    tag: 'czytanie ze zrozumieniem',
    time: 50,
  }),
};
let kind = '';
let next = last('jezyk-');
for (const line of read('words.txt')) {
  if (line.startsWith('[')) {
    kind = line.slice(1, -1);
    continue;
  }
  const cells = line.split('|');
  const q = WORDS[kind](cells);
  if (cells.length !== q.size || new Set(q.options).size !== 4)
    throw new Error(`Zły wiersz: ${line}`);
  const options = rw.shuffle(q.options);
  out.push({
    id: `jezyk-${++next}`,
    type: 'verbal_syn_ant',
    category: 'verbal',
    traits: [q.tag],
    tier: 'pro',
    text: q.text,
    options,
    correctIndex: options.indexOf(q.options[0]),
    explanation: q.why,
    timeLimitSec: q.time,
  });
}
out.push(
  ...reasoning(
    createRandom(Number(values.seed) + 3),
    Number(values.reasoning),
    last('logika-') + 1,
    new Set(out.map((q) => q.text)),
  ),
);

const head = JSON.stringify({
  name: 'Baza podstawowa',
  version: 2,
  note: 'Autorski materiał treningowy. Nie pochodzi z testu MultiSelect-R.',
});
// Pytania FREE są publiczne. PRO trafiają tylko na serwer, który sprawdza uprawnienie.
for (const [tier, path] of [
  ['free', '../../public/assets/questions.json'],
  ['pro', '../../server/questions-pro.json'],
]) {
  const rows = out.filter((q) => q.tier === tier).map((q) => JSON.stringify(q));
  writeFileSync(
    new URL(path, import.meta.url),
    `${head.slice(0, -1)},"questions":[\n${rows.join(',\n')}\n]}\n`,
  );
}
const by = Object.groupBy(out, (q) => q.category);
console.log(
  `Razem: ${out.length}`,
  Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])),
);
