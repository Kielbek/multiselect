/**
 * Zadania graficzne z reguły: generator najpierw wybiera regułę, potem rysuje pola,
 * więc poprawna odpowiedź wynika z konstrukcji. Każde zadanie sprawdza `finish`.
 */
const SHAPES = ['circle', 'triangle', 'square', 'pentagon', 'hexagon', 'star', 'cross'];
const FILLS = ['none', 'gray', 'solid'];
const NAMES = {
  circle: 'koło',
  triangle: 'trójkąt',
  square: 'kwadrat',
  pentagon: 'pięciokąt',
  hexagon: 'sześciokąt',
  star: 'gwiazda',
  cross: 'krzyż',
};
/** Po obrocie o tyle stopni kształt wygląda tak samo. */
const SYMMETRY = {
  circle: 1,
  triangle: 120,
  square: 90,
  pentagon: 72,
  hexagon: 60,
  star: 72,
  cross: 90,
  arrow: 360,
};

const normalize = (cells) => {
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - minX, y - minY]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const turn = (cells) => normalize(cells.map(([x, y]) => [2 - y, x]));
const mirror = (cells) => normalize(cells.map(([x, y]) => [2 - x, y]));
const turns = (cells) =>
  [0, 1, 2, 3].reduce((all, i) => [...all, i ? turn(all[i - 1]) : normalize(cells)], []);

/** Zapis wyglądu figury: dwa identycznie wyglądające rysunki dają ten sam tekst. */
export function look(cell) {
  return cell
    .map((s) => {
      if (s.kind === 'line')
        return (
          'line' +
          [
            [s.x, s.y],
            [s.x2, s.y2],
          ]
            .sort((a, b) => a[0] - b[0] || a[1] - b[1])
            .join()
        );
      if (s.kind === 'blocks') return `blocks${JSON.stringify(normalize(s.blocks))}${s.fill}`;
      const rotate = (((s.rotate ?? 0) % SYMMETRY[s.kind]) + SYMMETRY[s.kind]) % SYMMETRY[s.kind];
      return [s.kind, s.x ?? 50, s.y ?? 50, s.size ?? 30, rotate, s.fill ?? 'none'].join();
    })
    .sort()
    .join('|');
}

const shape = (kind, fill, extra = {}) => ({ kind, size: 30, fill, ...extra });

function finish(r, { text, figure, correct, wrong, count = 6, ...rest }) {
  const seen = new Set([look(correct)]);
  const distractors = [];
  for (const w of wrong) {
    if (distractors.length === count - 1) break;
    if (seen.has(look(w))) continue;
    seen.add(look(w));
    distractors.push(w);
  }
  if (distractors.length < Math.min(count - 1, 3)) return null;
  const optionFigures = r.shuffle([correct, ...distractors]);
  return {
    text,
    ...(figure ? { figure } : {}),
    optionFigures,
    correctIndex: optionFigures.indexOf(correct),
    ...rest,
  };
}

const MATRIX = 'Która figura pasuje w miejsce znaku zapytania?';

/** W każdym wierszu i kolumnie trzy kształty i trzy wypełnienia, każde raz. */
function latin(r) {
  const kinds = r.shuffle(SHAPES).slice(0, 3);
  const fills = r.shuffle(FILLS);
  const cells = Array.from({ length: 9 }, (_, i) => {
    const [row, col] = [Math.floor(i / 3), i % 3];
    return [shape(kinds[(row + col) % 3], fills[(row + 2 * col) % 3])];
  });
  const correct = cells[8];
  const wrong = r.shuffle(kinds.flatMap((k) => FILLS.map((f) => [shape(k, f)])));
  cells[8] = null;
  return finish(r, {
    text: MATRIX,
    figure: { layout: 'matrix', cells },
    correct,
    wrong,
    traits: ['matryce'],
    timeLimitSec: 45,
    hint: 'Sprawdź osobno kształt i osobno wypełnienie. Czego brakuje w ostatnim wierszu?',
    explanation: `W każdym wierszu i w każdej kolumnie każdy kształt i każde wypełnienie występuje raz. W trzecim wierszu brakuje kształtu: ${NAMES[correct[0].kind]}, z wypełnieniem ${{ none: 'pustym', gray: 'szarym', solid: 'czarnym' }[correct[0].fill]}.`,
  });
}

/** Trzecie pole wiersza powstaje z dwóch pierwszych: suma albo różnica linii. */
function lines(r) {
  const S = [
    [20, 20, 80, 20],
    [80, 20, 80, 80],
    [20, 80, 80, 80],
    [20, 20, 20, 80],
    [20, 20, 80, 80],
    [80, 20, 20, 80],
    [50, 20, 50, 80],
    [20, 50, 80, 50],
  ];
  const draw = (set) =>
    [...set]
      .sort()
      .map((i) => ({ kind: 'line', x: S[i][0], y: S[i][1], x2: S[i][2], y2: S[i][3] }));
  const xor = r.pick([true, false]);
  const combine = (a, b) =>
    S.map((_, i) => i).filter((i) =>
      xor ? a.includes(i) !== b.includes(i) : a.includes(i) || b.includes(i),
    );
  const rows = Array.from({ length: 3 }, () => {
    const order = r.shuffle(S.map((_, i) => i));
    // Wspólna linia w każdym wierszu odróżnia sumę od różnicy.
    const a = [order[0], ...order.slice(1, r.int(2, 3))];
    const b = [order[0], ...order.slice(3, r.int(4, 5))];
    return [a, b, combine(a, b)];
  });
  const [a, b, c] = rows[2];
  const toggled = r
    .shuffle(S.map((_, i) => i))
    .map((i) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]))
    .filter((x) => x.length);
  const other = xor
    ? [...new Set([...a, ...b])]
    : a.filter((i) => !b.includes(i)).concat(b.filter((i) => !a.includes(i)));
  const cells = rows.flat().map(draw);
  cells[8] = null;
  return finish(r, {
    text: MATRIX,
    figure: { layout: 'matrix', cells },
    correct: draw(c),
    wrong: [other, ...toggled].map(draw),
    traits: ['matryce'],
    timeLimitSec: 60,
    hint: 'Nałóż na siebie w myślach dwa pierwsze pola wiersza.',
    explanation: xor
      ? 'Trzecie pole powstaje po nałożeniu dwóch pierwszych, ale linie wspólne znikają. Zostają tylko te, które były w jednym z pól.'
      : 'Trzecie pole powstaje po nałożeniu dwóch pierwszych. Zostają wszystkie linie z obu pól.',
  });
}

/** Strzałka obraca się o stały kąt w wierszu, a wypełnienie zależy od wiersza. */
function rotationMatrix(r) {
  const step = r.pick([45, 90, 135]);
  const starts = r.shuffle([0, 45, 90, 135, 180, 225, 270, 315]).slice(0, 3);
  const fills = r.shuffle(FILLS);
  const cells = Array.from({ length: 9 }, (_, i) => [
    shape('arrow', fills[Math.floor(i / 3)], {
      rotate: (starts[Math.floor(i / 3)] + step * (i % 3)) % 360,
    }),
  ]);
  const correct = cells[8];
  const { rotate, fill } = correct[0];
  const wrong = [
    [45, fill],
    [180, fill],
    [315, fill],
    [0, fills[0]],
    [90, fill],
    [270, fill],
    [45, fills[1]],
  ].map(([d, f]) => [shape('arrow', f, { rotate: (rotate + d) % 360 })]);
  cells[8] = null;
  return finish(r, {
    text: MATRIX,
    figure: { layout: 'matrix', cells },
    correct,
    wrong,
    traits: ['matryce', 'obroty'],
    timeLimitSec: 45,
    hint: 'O ile stopni obraca się strzałka przy każdym kroku w prawo?',
    explanation: `W każdym wierszu strzałka obraca się o ${step}° zgodnie z ruchem wskazówek zegara, a jej wypełnienie się nie zmienia.`,
  });
}

/** Ciąg: strzałka się obraca, a kropka wędruje po rogach. */
function travelSeries(r) {
  const corners = [
    [16, 16],
    [84, 16],
    [84, 84],
    [16, 84],
  ];
  const step = r.pick([45, 90, 135, 270, 315]);
  const dir = r.pick([1, 3]);
  const [start, corner] = [r.pick([0, 45, 90, 180, 270]), r.int(0, 3)];
  const fill = r.pick(FILLS);
  const cell = (rot, c) => [
    shape('arrow', fill, { size: 24, rotate: rot % 360 }),
    { kind: 'circle', x: corners[c % 4][0], y: corners[c % 4][1], size: 7, fill: 'solid' },
  ];
  const cells = Array.from({ length: 5 }, (_, i) => cell(start + step * i, corner + dir * i));
  const [rot, c] = [start + step * 4, corner + dir * 4];
  const correct = cells[4];
  const wrong = [
    cell(rot, c + 2),
    cell(rot + 180, c),
    cell(rot + 360 - step, c),
    cell(rot, c + 1),
    cell(rot + step, c + dir),
    cell(rot + 180, c + 1),
  ];
  cells[4] = null;
  const clockwise = step <= 180;
  return finish(r, {
    text: 'Która figura będzie następna w ciągu?',
    figure: { layout: 'series', cells },
    correct,
    wrong,
    traits: ['ciągi figur', 'obroty'],
    timeLimitSec: 45,
    hint: 'Śledź osobno strzałkę i osobno kropkę.',
    explanation: `Strzałka obraca się o ${clockwise ? step : 360 - step}° ${clockwise ? 'zgodnie z ruchem' : 'przeciwnie do ruchu'} wskazówek zegara, a kropka przechodzi do kolejnego rogu ${dir === 1 ? 'zgodnie z ruchem' : 'przeciwnie do ruchu'} wskazówek.`,
  });
}

/** Ciąg: liczba kropek rośnie lub maleje, a kształty zmieniają się na przemian. */
function countSeries(r) {
  const [k1, k2] = r.shuffle(['circle', 'square', 'hexagon', 'pentagon']);
  const up = r.pick([true, false]);
  const step = r.pick([1, 2]);
  const from = up ? r.int(1, step === 1 ? 4 : 1) : r.int(step === 1 ? 5 : 9, 9);
  const dots = (n) =>
    Array.from({ length: n }, (_, i) => ({
      kind: 'circle',
      x: 35 + 15 * (i % 3),
      y: 35 + 15 * Math.floor(i / 3),
      size: 4.5,
      fill: 'solid',
    }));
  const cell = (k, n) => [shape(k, 'none', { size: 46 }), ...dots(n)];
  const cells = Array.from({ length: 5 }, (_, i) =>
    cell(i % 2 ? k2 : k1, from + (up ? step : -step) * i),
  );
  const n = from + (up ? step : -step) * 4;
  const correct = cells[4];
  const wrong = [
    cell(k2, n),
    ...r
      .shuffle([n - 1, n + 1, n + 2, n - 2].filter((x) => x >= 1 && x <= 9))
      .flatMap((x) => [cell(k1, x), cell(k2, x)]),
  ];
  cells[4] = null;
  return finish(r, {
    text: 'Która figura będzie następna w ciągu?',
    figure: { layout: 'series', cells },
    correct,
    wrong,
    traits: ['ciągi figur'],
    timeLimitSec: 40,
    hint: 'Policz kropki i sprawdź, co dzieje się z obramowaniem.',
    explanation: `Liczba kropek ${up ? 'rośnie' : 'maleje'} o ${step}, a kształt zmienia się na przemian. W ostatnim polu jest ${n === 1 ? '1 kropka' : n < 5 ? `${n} kropki` : `${n} kropek`}, a obramowanie to ${NAMES[k1]}.`,
  });
}

/** Losowa spójna figura z kwadratów, której odbicie nie jest żadnym jej obrotem. */
function chiral(r) {
  for (;;) {
    let cells = [[r.int(0, 2), r.int(0, 2)]];
    const size = r.int(4, 6);
    while (cells.length < size) {
      const [x, y] = r.pick(cells);
      const [dx, dy] = r.pick([
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]);
      const next = [x + dx, y + dy];
      if (
        next.every((v) => v >= 0 && v <= 2) &&
        !cells.some((c) => c[0] === next[0] && c[1] === next[1])
      )
        cells.push(next);
    }
    const all = turns(cells).map((c) => JSON.stringify(c));
    if (new Set(all).size === 4 && !all.includes(JSON.stringify(mirror(cells))))
      return normalize(cells);
  }
}
const block = (cells, fill) => [{ kind: 'blocks', size: 36, fill, blocks: cells }];

/** Cztery obroty tej samej figury i jedno odbicie. */
function oddOne(r) {
  const base = chiral(r);
  const fill = r.pick(['gray', 'solid']);
  return finish(r, {
    text: 'Cztery figury to ta sama figura po obrocie. Która do nich nie pasuje?',
    correct: block(turns(mirror(base))[r.int(0, 3)], fill),
    wrong: turns(base).map((c) => block(c, fill)),
    count: 5,
    traits: ['obroty', 'wyobraźnia przestrzenna'],
    timeLimitSec: 60,
    hint: 'Wybierz charakterystyczny róg i obracaj figurę w myślach. Jednej nie da się tak ułożyć.',
    explanation:
      'Cztery figury powstają z siebie przez obrót. Ta jedna jest odbiciem lustrzanym, więc żaden obrót jej nie dopasuje.',
  });
}

/** Wskaż obrót wzoru; błędne odpowiedzi to odbicia i figury z przesuniętym polem. */
function sameRotated(r) {
  const base = chiral(r);
  const fill = r.pick(['gray', 'solid']);
  const mirrored = r.shuffle(turns(mirror(base))).slice(0, 3);
  return finish(r, {
    text: 'Która figura to wzór po obrocie, bez odbicia lustrzanego?',
    figure: { layout: 'single', cells: [block(base, fill)] },
    correct: block(turns(base)[r.int(1, 3)], fill),
    wrong: mirrored.map((c) => block(c, fill)),
    count: 4,
    traits: ['obroty', 'wyobraźnia przestrzenna'],
    timeLimitSec: 60,
    hint: 'Obracaj wzór o 90° i porównuj. Odbicie wygląda podobnie, ale ma zamienione strony.',
    explanation:
      'Poprawna figura powstaje przez sam obrót wzoru. Pozostałe są jego odbiciami lustrzanymi.',
  });
}

/** A do B ma się tak jak C do ?: zamiana wypełnień, miejsc albo powielenie. */
function analogy(r) {
  const [k1, k2, k3, k4] = r.shuffle(['circle', 'triangle', 'square', 'hexagon', 'star']);
  const pair = (outer, inner, fo, fi) => [
    shape(outer, fo, { size: 42 }),
    shape(inner, fi, { size: 15 }),
  ];
  const [f1, f2] = r.pick([
    ['none', 'solid'],
    ['gray', 'none'],
    ['none', 'gray'],
    ['gray', 'solid'],
  ]);
  const rules = {
    swapShapes: [
      (o, i) => pair(i, o, f1, f2),
      'Kształty zamieniają się miejscami: wewnętrzny staje się zewnętrznym, a wypełnienia zostają na swoich pozycjach.',
    ],
    swapFills: [
      (o, i) => pair(o, i, f2, f1),
      'Kształty zostają, a wypełnienia zamieniają się miejscami.',
    ],
    swapBoth: [
      (o, i) => pair(i, o, f2, f1),
      'Kształty zamieniają się miejscami razem ze swoim wypełnieniem.',
    ],
  };
  const name = r.pick(Object.keys(rules));
  const [apply, explanation] = rules[name];
  const correct = apply(k3, k4);
  const wrong = [
    ...Object.values(rules).map(([f]) => f(k3, k4)),
    pair(k3, k4, f1, f2),
    apply(k3, k1),
    apply(k2, k4),
  ];
  return finish(r, {
    text: 'Druga figura powstaje z pierwszej. Która figura powstaje w ten sam sposób z trzeciej?',
    figure: {
      layout: 'analogy',
      cells: [pair(k1, k2, f1, f2), apply(k1, k2), pair(k3, k4, f1, f2), null],
    },
    correct,
    wrong,
    traits: ['analogie'],
    timeLimitSec: 50,
    hint: 'Sprawdź, co stało się z kształtem w środku, a co z wypełnieniem.',
    explanation,
  });
}

const GENERATORS = [
  latin,
  lines,
  rotationMatrix,
  travelSeries,
  countSeries,
  oddOne,
  sameRotated,
  analogy,
];

export function figural(r, count, freeCount) {
  const out = [];
  const seen = new Set();
  for (let guard = 0; out.length < count && guard < count * 60; guard++) {
    const q = GENERATORS[out.length % GENERATORS.length](r);
    if (!q) continue;
    const key = JSON.stringify([
      q.figure?.cells.map((c) => c && look(c)),
      q.optionFigures.map(look).sort(),
    ]);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `grafika-${String(out.length + 1).padStart(3, '0')}`,
      type: 'figural',
      category: 'figural',
      tier: out.length < freeCount ? 'free' : 'pro',
      ...q,
    });
  }
  if (out.length < count)
    throw new Error(`Udało się ułożyć tylko ${out.length} różnych zadań graficznych.`);
  return out;
}
