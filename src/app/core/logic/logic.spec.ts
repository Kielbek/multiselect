import baseJson from '../../../../public/assets/questions.json';
import { Answer, Question } from '../models/question.model';
import { minPairGap, pickQuestions, spreadPairs, toUnits } from './sampling';
import { buildReport, comparePair, trainingLevels } from './scoring';
import { validateQuestions } from './validation';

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
    expect(r.valid).toHaveLength(100);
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
    for (let seed = 1; seed <= 100; seed++) {
      for (const count of [10, 24, 60, 100]) {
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
