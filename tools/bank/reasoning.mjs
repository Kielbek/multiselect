/** Zadania na wnioskowanie, warunki, ciągi liter, szyfry i kalendarz z obliczonym kluczem. */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PEOPLE = [
  ['szachista', 'szachistą', 'szachiści', 'szachistami'],
  ['biegacz', 'biegaczem', 'biegacze', 'biegaczami'],
  ['ogrodnik', 'ogrodnikiem', 'ogrodnicy', 'ogrodnikami'],
  ['wędkarz', 'wędkarzem', 'wędkarze', 'wędkarzami'],
  ['fotograf', 'fotografem', 'fotografowie', 'fotografami'],
  ['żeglarz', 'żeglarzem', 'żeglarze', 'żeglarzami'],
  ['rowerzysta', 'rowerzystą', 'rowerzyści', 'rowerzystami'],
  ['pszczelarz', 'pszczelarzem', 'pszczelarze', 'pszczelarzami'],
  ['grzybiarz', 'grzybiarzem', 'grzybiarze', 'grzybiarzami'],
  ['pływak', 'pływakiem', 'pływacy', 'pływakami'],
  ['tancerz', 'tancerzem', 'tancerze', 'tancerzami'],
  ['kolekcjoner', 'kolekcjonerem', 'kolekcjonerzy', 'kolekcjonerami'],
];
const every = (a, b) => `Każdy ${a[0]} jest ${b[1]}.`;
const none = (a, b) => `Żaden ${a[0]} nie jest ${b[1]}.`;
const some = (a, b) => `Niektórzy ${a[2]} są ${b[3]}.`;

const SYLLOGISMS = [
  (a, b, c) => ({
    facts: [every(a, b), every(b, c)],
    ok: every(a, c),
    bad: [every(c, a), every(b, a), none(a, c)],
    why: `${a[0]} należy do grupy „${b[2]}”, a cała ta grupa należy do grupy „${c[2]}”. Odwrotny kierunek nie musi być prawdziwy.`,
  }),
  (a, b, c) => ({
    facts: [none(a, b), every(c, b)],
    ok: none(c, a),
    bad: [every(a, c), some(c, a), every(b, c)],
    why: `Grupy „${a[2]}” i „${b[2]}” nie mają wspólnych osób, a ${c[2]} są w tej drugiej.`,
  }),
  (a, b, c) => ({
    facts: [some(a, b), every(b, c)],
    ok: some(a, c),
    bad: [every(a, c), every(c, b), none(c, a)],
    why: `Osoby, które należą do obu pierwszych grup, należą też do grupy „${c[2]}”. O pozostałych nic nie wiemy.`,
  }),
  (a, b, c) => ({
    facts: [every(a, b), none(b, c)],
    ok: none(a, c),
    bad: [every(c, a), some(a, c), every(b, a)],
    why: `${a[2]} są częścią grupy „${b[2]}”, a ta nie ma wspólnych osób z grupą „${c[2]}”.`,
  }),
];
const upper = (s) => s[0].toUpperCase() + s.slice(1);
function syllogism(r, i) {
  const q = SYLLOGISMS[i % SYLLOGISMS.length](...r.shuffle(PEOPLE).slice(0, 3));
  return {
    text: `${r.shuffle(q.facts).join(' ')} Co na pewno z tego wynika?`,
    ok: q.ok.slice(0, -1),
    bad: q.bad.map((b) => b.slice(0, -1)),
    explanation: upper(q.why),
    hint: 'Narysuj kółka dla każdej grupy i sprawdź, które leżą w środku innych.',
    tag: 'wnioskowanie',
    time: 60,
  };
}

// jeśli P | to Q | P jako zdanie | nie P | Q jako zdanie | nie Q
const RULES = [
  'pada deszcz|trening jest w hali|Pada deszcz|Nie pada deszcz|Trening jest w hali|Trening nie jest w hali',
  'drzwi są otwarte|świeci się lampka|Drzwi są otwarte|Drzwi nie są otwarte|Świeci się lampka|Lampka się nie świeci',
  'jest niedziela|sklep jest zamknięty|Jest niedziela|Nie jest niedziela|Sklep jest zamknięty|Sklep jest otwarty',
  'Ola ma dyżur|jej auto stoi na parkingu|Ola ma dyżur|Ola nie ma dyżuru|Auto Oli stoi na parkingu|Auta Oli nie ma na parkingu',
  'bateria jest pusta|radio milczy|Bateria jest pusta|Bateria nie jest pusta|Radio milczy|Radio gra',
  'ktoś jest w biurze|alarm jest wyłączony|Ktoś jest w biurze|Nikogo nie ma w biurze|Alarm jest wyłączony|Alarm jest włączony',
  'droga jest zamknięta|autobus jedzie objazdem|Droga jest zamknięta|Droga nie jest zamknięta|Autobus jedzie objazdem|Autobus nie jedzie objazdem',
  'Jan jest chory|zastępuje go Ewa|Jan jest chory|Jan nie jest chory|Ewa zastępuje Jana|Ewa nie zastępuje Jana',
  'temperatura jest poniżej zera|działa ogrzewanie|Temperatura jest poniżej zera|Temperatura nie jest poniżej zera|Ogrzewanie działa|Ogrzewanie nie działa',
  'zebranie się odbywa|sala jest zajęta|Zebranie się odbywa|Zebranie się nie odbywa|Sala jest zajęta|Sala jest wolna',
].map((row) => row.split('|'));
function condition(r, i) {
  const [p, q, isP, notP, isQ, notQ] = RULES[Math.floor(i / 2) % RULES.length];
  const unknown = `Nie wiadomo, czy ${p}`;
  const back = i % 2 === 0;
  return {
    text: `Zawsze gdy ${p}, ${q}. ${back ? notQ : isQ}. Co z tego wynika?`,
    ok: back ? notP : unknown,
    bad: [isP, back ? unknown : notP, `Zasada „zawsze gdy ${p}, ${q}” jest fałszywa`],
    explanation: back
      ? `Gdy ${p}, zawsze ${q}. Tego skutku nie ma, więc nie ma też przyczyny.`
      : `Wiemy, co się dzieje, gdy ${p}. Zasada nie mówi jednak, że to jedyny możliwy powód.`,
    hint: 'Sprawdź, czy ten skutek może mieć też inną przyczynę.',
    tag: 'warunki',
    time: 45,
  };
}

function letters(r) {
  const kind = r.int(0, 2);
  const [a, d] = [r.int(0, 5), r.int(2, 4)];
  const at =
    kind === 0
      ? (i) => a + d * i
      : kind === 1
        ? (i) => 25 - a - d * i
        : (i) => a + (i * (i + 1)) / 2;
  const shown = [0, 1, 2, 3, 4].map(at);
  const next = at(5);
  if ([...shown, next].some((n) => n < 0 || n > 25)) return null;
  const rule = [
    `Przesuwamy się o ${d} ${d < 5 ? 'litery' : 'liter'} do przodu.`,
    `Przesuwamy się o ${d} ${d < 5 ? 'litery' : 'liter'} do tyłu.`,
    'Przesuwamy się o 1, 2, 3, 4 i 5 liter do przodu.',
  ][kind];
  return {
    text: `Jaka litera będzie następna: ${shown.map((n) => ABC[n]).join(', ')}, …? Alfabet: ${[...ABC].join(' ')}.`,
    ok: ABC[next],
    bad: r
      .shuffle([next - 1, next + 1, next - 2, next + 2].filter((n) => n >= 0 && n < 26))
      .map((n) => ABC[n]),
    explanation: `${rule} Następna litera to ${ABC[next]}.`,
    hint: 'Policz, o ile miejsc w alfabecie przesuwa się każda litera.',
    tag: 'ciągi liter',
    time: 50,
  };
}

const CODE = [
  'KOT',
  'DOM',
  'LAS',
  'MOST',
  'RYBA',
  'NOGA',
  'PIES',
  'OKNO',
  'KLUCZ',
  'LAMPA',
  'ROWER',
  'WODA',
  'MAPA',
  'TOR',
  'SOWA',
  'KURTKA',
  'PARK',
  'DROGA',
];
const shift = (word, n) => [...word].map((ch) => ABC[(ABC.indexOf(ch) + n + 26) % 26]).join('');
function cipher(r) {
  const [a, b] = r.shuffle(CODE);
  const n = r.pick([-3, -2, -1, 1, 2, 3]);
  const size = Math.abs(n);
  const ok = shift(b, n);
  return {
    text: `Słowo ${a} zapisano szyfrem jako ${shift(a, n)}. Jak tym samym szyfrem zapisać słowo ${b}? Alfabet: ${[...ABC].join(' ')}.`,
    ok,
    bad: r
      .shuffle([shift(b, -n), shift(b, n + 1), shift(b, n - 1), [...ok].reverse().join('')])
      .filter((x) => x !== b),
    explanation: `Każdą literę zastępuje litera o ${size} ${size === 1 ? 'miejsce' : 'miejsca'} ${n > 0 ? 'dalej' : 'wcześniej'} w alfabecie.`,
    hint: 'Porównaj pierwsze litery i policz przesunięcie.',
    tag: 'szyfry',
    time: 60,
  };
}

const DAYS = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
const DAY_WAS = [
  'Wczoraj był poniedziałek',
  'Wczoraj był wtorek',
  'Wczoraj była środa',
  'Wczoraj był czwartek',
  'Wczoraj był piątek',
  'Wczoraj była sobota',
  'Wczoraj była niedziela',
];
function calendar(r) {
  const d = r.int(0, 6);
  const n = r.int(9, 40);
  if (n % 7 === 0) return null;
  const kind = r.int(0, 2);
  const [text, today, sign] = [
    [`Dziś jest ${DAYS[d]}. Jaki dzień tygodnia będzie za ${n} dni?`, d, 1],
    [`Dziś jest ${DAYS[d]}. Jaki dzień tygodnia był ${n} dni temu?`, d, -1],
    [`${DAY_WAS[d]}. Jaki dzień tygodnia będzie za ${n} dni od dziś?`, d + 1, 1],
  ][kind];
  const day = (k) => DAYS[(((today + k) % 7) + 7) % 7];
  const rest = n % 7;
  return {
    text,
    ok: day(sign * n),
    bad: r.shuffle([day(sign * n + 1), day(sign * n - 1), day(-sign * n), day(0)]),
    explanation: `Co 7 dni wypada ten sam dzień. ${n} dni to ${Math.floor(n / 7)} razy 7 i reszta ${rest}. Liczymy więc ${rest} ${rest === 1 ? 'dzień' : 'dni'} ${sign > 0 ? 'do przodu' : 'do tyłu'}${kind === 2 ? `, zaczynając od dzisiaj, czyli ${DAYS[today % 7]}` : ''}.`,
    hint: 'Odejmij pełne tygodnie. Liczy się tylko reszta.',
    tag: 'kalendarz',
    time: 45,
  };
}

const KINDS = [syllogism, condition, letters, cipher, calendar];
export function reasoning(r, count, startAt, taken) {
  const out = [];
  const made = KINDS.map(() => 0);
  // Po nieudanej próbie bierzemy następny typ, bo któryś mógł się wyczerpać.
  let misses = 0;
  for (let guard = 0; out.length < count && guard < count * 80; guard++) {
    const kind = (out.length + misses) % KINDS.length;
    const q = KINDS[kind](r, made[kind]);
    if (!q || taken.has(q.text)) {
      misses++;
      continue;
    }
    const bad = [...new Set(q.bad)].filter((b) => b !== q.ok).slice(0, 3);
    if (bad.length < 3) {
      misses++;
      continue;
    }
    taken.add(q.text);
    made[kind]++;
    const options = r.shuffle([q.ok, ...bad]);
    out.push({
      id: `logika-${startAt + out.length}`,
      type: 'logic',
      category: 'logic',
      traits: [q.tag],
      tier: 'pro',
      text: q.text,
      options,
      correctIndex: options.indexOf(q.ok),
      hint: q.hint,
      explanation: q.explanation,
      timeLimitSec: q.time,
    });
  }
  if (out.length < count) throw new Error(`Udało się ułożyć tylko ${out.length} zadań.`);
  return out;
}
