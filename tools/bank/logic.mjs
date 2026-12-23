/** Zadania liczbowe i porządkowe z obliczonym kluczem. */
const numeric = (answer, unit, near) => ({
  ok: `${answer}${unit}`,
  bad: near.filter((n) => n > 0 && n !== answer && Number.isInteger(n)).map((n) => `${n}${unit}`),
});

const SERIES = [
  (r) => {
    const [a, d] = [r.int(2, 30), r.int(3, 14)];
    return [(i) => a + d * i, `Każda liczba jest większa od poprzedniej o ${d}.`];
  },
  (r) => {
    const [d, a] = [r.int(3, 12), r.int(90, 140)];
    return [(i) => a - d * i, `Każda liczba jest mniejsza od poprzedniej o ${d}.`];
  },
  (r) => {
    const [a, q] = [r.int(1, 7), r.pick([2, 3])];
    return [
      (i) => a * q ** i,
      `Każda liczba jest ${q === 2 ? 'dwa' : 'trzy'} razy większa od poprzedniej.`,
    ];
  },
  (r) => {
    const [a, s] = [r.int(1, 20), r.int(1, 6)];
    return [
      (i) => a + s * i + (i * (i - 1)) / 2,
      `Różnice między liczbami rosną o 1, zaczynając od ${s}.`,
    ];
  },
  (r) => {
    const [a, p, m] = [r.int(10, 30), r.int(6, 12), r.int(2, 5)];
    return [
      (i) => a + p * Math.ceil(i / 2) - m * Math.floor(i / 2),
      `Na przemian dodajemy ${p} i odejmujemy ${m}.`,
    ];
  },
  (r) => {
    const [a, b, da, db] = [r.int(1, 9), r.int(30, 50), r.int(2, 6), r.int(2, 6)];
    return [
      (i) => (i % 2 ? b - db * ((i - 1) / 2) : a + da * (i / 2)),
      `To dwa przeplecione ciągi: jeden rośnie o ${da}, drugi maleje o ${db}.`,
    ];
  },
  (r) => {
    const c = r.int(1, 9);
    return [(i) => (i + 1) ** 2 + c, `To kwadraty kolejnych liczb powiększone o ${c}.`];
  },
  (r) => {
    const a = r.int(2, 9);
    const c = r.int(1, 4);
    return [
      (i) => {
        let v = a;
        for (let k = 0; k < i; k++) v = v * 2 + c;
        return v;
      },
      `Każdą liczbę mnożymy przez 2 i dodajemy ${c}.`,
    ];
  },
];
function series(r, i) {
  const [f, rule] = SERIES[i % SERIES.length](r);
  const shown = [0, 1, 2, 3, 4, 5].map(f);
  const next = f(6);
  if (shown.some((n) => n < 1) || next < 1) return null;
  const step = shown[5] - shown[4];
  return {
    text: `Jaka liczba będzie następna: ${shown.join(', ')}, …?`,
    ...numeric(
      next,
      '',
      r.shuffle([next + 1, next - 1, next + 2, next - 2, shown[5] + step, next + 10]),
    ),
    explanation: `${rule} Następna liczba to ${next}.`,
    hint: 'Wypisz różnice między sąsiednimi liczbami, a potem między co drugą.',
    tag: 'ciągi liczbowe',
    time: 50,
  };
}

const WORD = [
  (r) => {
    const [v, t] = [r.pick([60, 72, 84, 90, 96, 108, 120]), r.pick([10, 15, 20, 25, 40, 45])];
    const s = (v * t) / 60;
    return (
      Number.isInteger(s) && {
        text: `Radiowóz jedzie ze stałą prędkością ${v} km/h. Ile kilometrów pokona w ${t} minut?`,
        ...numeric(s, ' km', [s + 3, s - 3, s + 6, s * 2, s + 1]),
        explanation: `${v} km/h to ${v / 60} km na minutę: ${v / 60} × ${t} = ${s} km.`
          .replaceAll('.', ',')
          .replace(/,$/, '.'),
        hint: 'Ile kilometrów przejeżdża w ciągu jednej minuty?',
        tag: 'obliczenia',
        time: 60,
      }
    );
  },
  (r) => {
    const [p, base] = [
      r.pick([5, 10, 15, 20, 25, 30, 40]),
      r.pick([80, 120, 160, 200, 240, 300, 360, 400, 480]),
    ];
    const x = (p * base) / 100;
    return {
      text: `W naborze wzięło udział ${base} osób. Test sprawności zaliczyło ${100 - p}% z nich. Ile osób go nie zaliczyło?`,
      ...numeric(x, '', [base - x, x + 10, x * 2, x + 4, x - 4]),
      explanation: `Testu nie zaliczyło ${p}% osób, czyli ${base} × ${p} : 100 = ${x}.`,
      hint: 'Pytanie dotyczy tych, którzy nie zaliczyli.',
      tag: 'procenty',
      time: 60,
    };
  },
  (r) => {
    const [n, d, m] = [r.pick([2, 3, 4, 6]), r.pick([6, 8, 12]), r.pick([2, 3, 4, 6, 8])];
    const x = (n * d) / m;
    return (
      n !== m &&
      Number.isInteger(x) && {
        text: `Zespół ${n}-osobowy przeszukuje teren w ${d} godzin. Ile godzin zajmie to zespołowi ${m}-osobowemu, który pracuje w tym samym tempie?`,
        ...numeric(x, ' godz.', [(d * m) / n, d, x + 1, x + 2, x - 1, x + 3]),
        explanation: `Cała praca to ${n} × ${d} = ${n * d} osobogodzin. ${n * d} : ${m} = ${x} godz.`,
        hint: 'Policz najpierw, ile godzin pracowałaby jedna osoba.',
        tag: 'obliczenia',
        time: 75,
      }
    );
  },
  (r) => {
    const [h, m, dur] = [
      r.int(6, 20),
      r.pick([5, 10, 20, 25, 40, 50]),
      r.pick([75, 95, 110, 135, 150, 165]),
    ];
    const f = (t) => `${Math.floor(t / 60) % 24}:${String(t % 60).padStart(2, '0')}`;
    const end = h * 60 + m + dur;
    return {
      text: `Interwencja zaczęła się o ${h}:${String(m).padStart(2, '0')} i trwała ${Math.floor(dur / 60)} godz. ${dur % 60} min. O której się skończyła?`,
      ok: f(end),
      bad: [f(end + 10), f(end - 10), f(end + 60), f(end - 60), f(end + 30)],
      explanation: `Dodaj najpierw pełne godziny, a potem minuty. Wynik to ${f(end)}.`,
      hint: 'Uważaj na przejście przez pełną godzinę.',
      tag: 'obliczenia',
      time: 60,
    };
  },
];

const NAMES = [
  'Anna',
  'Bartek',
  'Celina',
  'Darek',
  'Ewa',
  'Filip',
  'Gosia',
  'Hubert',
  'Iza',
  'Jacek',
  'Kasia',
  'Leon',
];
function ordering(r) {
  const order = r.shuffle(NAMES).slice(0, 5);
  const facts = r.shuffle(
    order
      .slice(1)
      .map((low, i) =>
        r.int(0, 1)
          ? `${order[i]} ma więcej punktów niż ${low}.`
          : `${low} ma mniej punktów niż ${order[i]}.`,
      ),
  );
  const [at, question] = r.pick([
    [0, 'Kto ma najwięcej punktów?'],
    [4, 'Kto ma najmniej punktów?'],
    [1, 'Kto jest na drugim miejscu?'],
    [2, 'Kto jest dokładnie w środku?'],
  ]);
  return {
    text: `${facts.join(' ')} ${question}`,
    ok: order[at],
    bad: r.shuffle(order.filter((_, i) => i !== at)),
    explanation: `Od największej liczby punktów: ${order.join(', ')}.`,
    hint: 'Zapisz imiona w jednym rzędzie i dopisuj kolejne informacje.',
    tag: 'porządkowanie',
    time: 75,
  };
}

export function logic(r, count, startAt, taken) {
  const out = [];
  for (let i = 0, guard = 0; out.length < count && guard < count * 60; guard++, i++) {
    // Na cztery zadania: dwa ciągi, jedno tekstowe, jedno porządkowe.
    const slot = out.length % 4;
    const q =
      slot < 2
        ? series(r, r.int(0, SERIES.length - 1))
        : slot === 2
          ? r.pick(WORD)(r)
          : ordering(r);
    if (!q || taken.has(q.text)) continue;
    const bad = [...new Set(q.bad)].filter((b) => b !== q.ok).slice(0, 3);
    if (bad.length < 3) continue;
    taken.add(q.text);
    const options = r.shuffle([q.ok, ...bad]);
    out.push({
      id: `logika-${String(startAt + out.length).padStart(2, '0')}`,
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
  if (out.length < count) throw new Error(`Udało się ułożyć tylko ${out.length} zadań logicznych.`);
  return out;
}
