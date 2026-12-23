import freeJson from '../../../../public/assets/questions.json';
import proJson from '../../../../server/questions-pro.json';
import { Answer, Question } from '../models/question.model';
import { minPairGap, pickQuestions, spreadPairs, toUnits } from './sampling';
import { buildReport, comparePair, trainingLevels } from './scoring';
import { validateQuestions } from './validation';

const baseJson = { ...freeJson, questions: [...freeJson.questions, ...proJson.questions] };
const bank = validateQuestions(baseJson).valid;

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const q = (over: Partial<Question>): Question => ({
  id: 'x',
  type: 'likert',
  category: 'work',
  traits: [],
  tier: 'free',
  text: 'Tekst',
  explanation: 'Opis',
  keyed: 1,
  ...over,
});
const ans = (id: string, value: number | null): [string, Answer] => [
  id,
  { questionId: id, value, ms: 1, timedOut: value === null },
];

describe('baza podstawowa', () => {
  it('przechodzi walidację bez błędów i ostrzeżeń', () => {
    const r = validateQuestions(baseJson);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.valid).toHaveLength(baseJson.questions.length);
    expect(r.valid.length).toBeGreaterThanOrEqual(400);
  });
  it('ma w każdej parze zgodne tiery i kierunek punktacji', () => {
    for (const [a, b] of toUnits(bank).pairs) {
      expect(a.tier).toBe(b.tier);
      expect(a.keyed === b.keyed).toBe(a.consistencyRule === 'same');
    }
  });
  it('wystarcza na darmowe sesje', () => {
    const free = bank.filter((x) => x.tier === 'free');
    expect(pickQuestions(free, 24)).toHaveLength(24);
    expect(free.filter((x) => x.category === 'verbal')).toHaveLength(10);
    expect(pickQuestions(free, 10, true)).toHaveLength(10);
  });
});

describe('losowanie', () => {
  it('nie dzieli par, nie powtarza pytań i rozrzuca pary', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const count of [10, 24, 100, 400]) {
        const seq = spreadPairs(pickQuestions(bank, count, false, seeded(seed)), seeded(seed + 7));
        expect(seq.length).toBe(count);
        expect(new Set(seq.map((x) => x.id)).size).toBe(count);
        expect(toUnits(seq).singles.every((x) => !x.pairId)).toBe(true);
        expect(minPairGap(seq)).toBeGreaterThanOrEqual(Math.min(10, Math.floor(count / 3)));
      }
    }
  });
});

describe('spójność', () => {
  const a = q({ id: 'a', pairId: 'p', consistencyRule: 'opposite' });
  const b = q({ id: 'b', pairId: 'p', consistencyRule: 'opposite', keyed: -1 });
  it('rozróżnia zgodność, napięcie i sprzeczność', () => {
    expect(comparePair(a, 5, b, 1).status).toBe('consistent');
    expect(comparePair(a, 3, b, 3).status).toBe('consistent');
    expect(comparePair(a, 5, b, 3).status).toBe('tension');
    expect(comparePair(a, 5, b, 5).status).toBe('contradiction');
  });
  it('porównuje yn z likert na wspólnej skali', () => {
    const yn = q({ id: 'c', type: 'yn', pairId: 'p', consistencyRule: 'same' });
    const li = q({ id: 'd', pairId: 'p', consistencyRule: 'same' });
    expect(comparePair(yn, 1, li, 5).delta).toBe(0);
    expect(comparePair(yn, 0, li, 5).status).toBe('contradiction');
  });
  it('pomija niepełne pary, liczy przekroczony czas jako błąd i zdania idealne', () => {
    const task = q({
      id: 't',
      type: 'logic',
      category: 'logic',
      options: ['1', '2'],
      correctIndex: 0,
    });
    const ideal = q({ id: 'i', type: 'yn', desirability: true });
    const r = buildReport([a, b, task, ideal], new Map([ans('a', 5), ans('t', null), ans('i', 1)]));
    expect(r.pairs).toEqual([]);
    expect(r.index).toBeNull();
    expect(r.desirability).toEqual({ idealized: 1, total: 1 });
    expect(r.profile.find((p) => p.category === 'logic')).toMatchObject({
      gradable: 1,
      correct: 0,
    });
    expect(r.profile.find((p) => p.category === 'work')?.intensity).toBe(100);
  });
  it('bez podejść zwraca brak danych, a nie zero', () => {
    expect(trainingLevels([]).every((l) => l.value === null)).toBe(true);
  });
});

describe('walidacja importu', () => {
  it('odrzuca złe rekordy pojedynczo', () => {
    const r = validateQuestions([
      q({ id: 'ok', text: 'Nowe pytanie' }),
      null,
      q({ id: 'k', text: 'Bez klucza', keyed: undefined }),
      q({
        id: 'l',
        text: 'Zły indeks',
        type: 'logic',
        category: 'logic',
        options: ['a', 'b'],
        correctIndex: 2,
      }),
      q({ id: 'ok', text: 'Inny tekst' }),
      q({ id: 'dup', text: 'nowe  PYTANIE!' }),
    ]);
    expect(r.valid.map((x) => x.id)).toEqual(['ok']);
    expect(r.errors).toHaveLength(5);
  });
  it('niepełną parę zamienia w zwykłe pytanie i ostrzega', () => {
    const r = validateQuestions([q({ id: 'solo', pairId: 'p', consistencyRule: 'same' })]);
    expect(r.valid[0].pairId).toBeUndefined();
    expect(r.warnings).toHaveLength(1);
  });
  it('nie skleja par z różnych paczek', () => {
    const pair = ['1', '2'].map((n) =>
      q({ id: `n${n}`, text: `Nowe ${n}`, pairId: 'para-01', consistencyRule: 'same' }),
    );
    const r = validateQuestions(pair, bank, 'pack-1');
    expect(r.valid.map((x) => x.pairId)).toEqual(['pack-1:para-01', 'pack-1:para-01']);
  });
  it('odrzuca plik o złej strukturze', () => {
    for (const bad of [null, 5, 'x', {}, { questions: 1 }])
      expect(validateQuestions(bad).errors).toHaveLength(1);
  });
});

describe('klucze zadań', () => {
  const figural = bank.filter((x) => x.type === 'figural');

  it('matryce kształtów: poprawna jest jedyna figura, która domyka wiersz i kolumnę', () => {
    const latin = figural.filter((x) => x.hint?.startsWith('Sprawdź osobno kształt'));
    expect(latin.length).toBeGreaterThan(10);
    for (const x of latin) {
      const cells = x.figure!.cells;
      const fits = x.optionFigures!.filter((option) =>
        [
          [6, 7],
          [2, 5],
        ].every((line) =>
          line.every(
            (i) => cells[i]![0].kind !== option[0].kind && cells[i]![0].fill !== option[0].fill,
          ),
        ),
      );
      expect(fits).toEqual([x.optionFigures![x.correctIndex!]]);
    }
  });

  it('matryce linii: trzecie pole wynika z dwóch pierwszych', () => {
    const set = (c: unknown) => new Set((c as object[]).map((l) => JSON.stringify(l)));
    const lines = figural.filter((x) => x.hint?.startsWith('Nałóż'));
    expect(lines.length).toBeGreaterThan(10);
    for (const x of lines) {
      const c = x.figure!.cells;
      const same = (a: Set<string>, b: Set<string>) =>
        a.size === b.size && [...a].every((v) => b.has(v));
      const union = (a: Set<string>, b: Set<string>) => new Set([...a, ...b]);
      const xor = (a: Set<string>, b: Set<string>) =>
        new Set([...union(a, b)].filter((v) => a.has(v) !== b.has(v)));
      const rules = [union, xor].filter((f) =>
        [0, 3].every((i) => same(f(set(c[i]), set(c[i + 1])), set(c[i + 2]))),
      );
      expect(rules).toHaveLength(1);
      const hits = x.optionFigures!.filter((o) => same(rules[0](set(c[6]), set(c[7])), set(o)));
      expect(hits).toEqual([x.optionFigures![x.correctIndex!]]);
    }
  });

  it('obroty: dokładnie jedna figura różni się od pozostałych', () => {
    const turns = (blocks: [number, number][]) => {
      let cells = blocks;
      const out: string[] = [];
      for (let i = 0; i < 4; i++) {
        cells = cells.map(([a, b]) => [2 - b, a] as [number, number]);
        const [mx, my] = [Math.min(...cells.map((k) => k[0])), Math.min(...cells.map((k) => k[1]))];
        cells = cells.map(([a, b]) => [a - mx, b - my] as [number, number]);
        out.push(JSON.stringify([...cells].sort((p, r) => p[0] - r[0] || p[1] - r[1])));
      }
      return out.sort()[0];
    };
    const odd = figural.filter((x) => !x.figure);
    const same = figural.filter((x) => x.figure?.layout === 'single');
    expect(Math.min(odd.length, same.length)).toBeGreaterThan(10);
    for (const x of odd) {
      const ids = x.optionFigures!.map((o) => turns(o[0].blocks!));
      expect(ids.filter((id) => id === ids[x.correctIndex!])).toHaveLength(1);
      expect(new Set(ids).size).toBe(2);
    }
    for (const x of same) {
      const model = turns(x.figure!.cells[0]![0].blocks!);
      const hits = x.optionFigures!.flatMap((o, i) => (turns(o[0].blocks!) === model ? [i] : []));
      expect(hits).toEqual([x.correctIndex]);
    }
  });

  it('odrzuca złą figurę z importu', () => {
    const good = figural.find((x) => x.figure?.layout === 'matrix')!;
    const bad = [
      { ...good, id: 'z1', figure: { layout: 'matrix', cells: good.figure!.cells.slice(1) } },
      { ...good, id: 'z2', optionFigures: [[{ kind: 'smok' }], [], []] },
      {
        ...good,
        id: 'z3',
        optionFigures: [good.optionFigures![0], good.optionFigures![0], good.optionFigures![1]],
      },
      { ...good, id: 'z4', correctIndex: 9 },
    ];
    expect(validateQuestions(bad).errors).toHaveLength(4);
    expect(validateQuestions([{ ...good, id: 'kopia' }], bank).errors).toHaveLength(1);
  });
});
