import {
  Answer,
  AnswerValue,
  Attempt,
  CATEGORIES,
  Category,
  CategoryScore,
  ConsistencyReport,
  PairResult,
  PairStatus,
  Question,
  TASK_CATEGORIES,
  isGradable,
  isSelfReport,
} from '../models/question.model';

/** Zgoda ze zdaniem w skali 0–1. */
export function agreement(q: Question, value: AnswerValue): number {
  return q.type === 'likert' ? (value - 1) / 4 : value;
}

export function comparePair(
  a: Question,
  va: AnswerValue,
  b: Question,
  vb: AnswerValue,
): PairResult {
  const x = agreement(a, va);
  const y = agreement(b, vb);
  const rule = a.consistencyRule ?? 'same';
  const delta = Math.abs(x - (rule === 'same' ? y : 1 - y));
  const status: PairStatus =
    delta <= 0.25 ? 'consistent' : delta <= 0.5 ? 'tension' : 'contradiction';
  return {
    pairId: a.pairId!,
    category: a.category,
    rule,
    firstId: a.id,
    secondId: b.id,
    firstValue: va,
    secondValue: vb,
    delta,
    status,
  };
}

export const isCorrect = (q: Question, value: AnswerValue | null): boolean =>
  isGradable(q) && value !== null && value === q.correctIndex;

/** Odpowiedź potwierdzająca zdanie „zbyt idealne”. */
export const isIdealized = (q: Question, value: AnswerValue): boolean =>
  !!q.desirability && (q.keyed === -1 ? 1 - agreement(q, value) : agreement(q, value)) >= 0.75;

export function buildReport(
  questions: readonly Question[],
  answers: ReadonlyMap<string, Answer>,
): ConsistencyReport {
  const pairs: PairResult[] = [];
  const open = new Map<string, Question>();
  const desirability = { idealized: 0, total: 0 };
  const acc = new Map<Category, CategoryScore & { sum: number; self: number }>();
  const bucket = (category: Category) => {
    let b = acc.get(category);
    if (!b) {
      b = {
        category,
        answered: 0,
        correct: 0,
        gradable: 0,
        intensity: null,
        pairs: 0,
        pairAgreement: 0,
        sum: 0,
        self: 0,
      };
      acc.set(category, b);
    }
    return b;
  };

  for (const q of questions) {
    const answer = answers.get(q.id);
    if (!answer) continue;
    const b = bucket(q.category);
    const value = answer.value;
    if (isGradable(q)) {
      // Przekroczenie czasu liczy się jako brak trafnej odpowiedzi.
      b.gradable++;
      if (isCorrect(q, value)) b.correct++;
    }
    if (value === null) continue;
    b.answered++;
    if (!isSelfReport(q)) continue;

    const level = agreement(q, value);
    if (q.desirability) {
      desirability.total++;
      if (isIdealized(q, value)) desirability.idealized++;
    } else {
      b.self++;
      b.sum += q.keyed === -1 ? 1 - level : level;
    }
    if (q.pairId) {
      const partner = open.get(q.pairId);
      if (partner) {
        const pair = comparePair(partner, answers.get(partner.id)!.value!, q, value);
        pairs.push(pair);
        b.pairs++;
        b.pairAgreement += 1 - pair.delta;
      } else open.set(q.pairId, q);
    }
  }

  const profile = CATEGORIES.flatMap((c) => {
    const b = acc.get(c);
    if (!b) return [];
    const { sum, self, ...score } = b;
    return [{ ...score, intensity: self ? Math.round((sum / self) * 100) : null }];
  });
  return {
    pairs: pairs.sort((a, b) => b.delta - a.delta),
    index: pairs.length
      ? Math.round((pairs.reduce((s, p) => s + 1 - p.delta, 0) / pairs.length) * 100)
      : null,
    contradictions: pairs.filter((p) => p.status === 'contradiction').length,
    tensions: pairs.filter((p) => p.status === 'tension').length,
    desirability,
    profile,
  };
}

export interface TrainingLevel {
  category: Category;
  /** 0–100: trafność (zadania) albo zgodność par (samoopis). null = brak danych. */
  value: number | null;
  basis: 'accuracy' | 'consistency';
  sample: number;
}

/** Łączy ostatnie podejścia we wskaźnik treningowy dla każdej kategorii. */
export function trainingLevels(attempts: readonly Attempt[]): TrainingLevel[] {
  return CATEGORIES.map((category) => {
    const scores = attempts.flatMap((a) => a.report.profile.filter((p) => p.category === category));
    const basis = TASK_CATEGORIES.includes(category) ? 'accuracy' : 'consistency';
    const sample = scores.reduce((s, p) => s + (basis === 'accuracy' ? p.gradable : p.pairs), 0);
    const points = scores.reduce(
      (s, p) => s + (basis === 'accuracy' ? p.correct : p.pairAgreement),
      0,
    );
    return { category, basis, sample, value: sample ? Math.round((points / sample) * 100) : null };
  });
}

export const WEAK_THRESHOLD = 75;

export const weakCategories = (levels: readonly TrainingLevel[]): TrainingLevel[] =>
  levels
    .filter((l) => l.value !== null && l.value < WEAK_THRESHOLD)
    .sort((a, b) => a.value! - b.value!);
