import { Category, Question } from '../models/question.model';

export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Dzieli pulę na kompletne pary i pytania pojedyncze. */
export function toUnits(pool: readonly Question[]): { pairs: Question[][]; singles: Question[] } {
  const groups = new Map<string, Question[]>();
  const singles: Question[] = [];
  for (const q of pool) {
    if (q.pairId) groups.set(q.pairId, [...(groups.get(q.pairId) ?? []), q]);
    else singles.push(q);
  }
  const pairs: Question[][] = [];
  for (const g of groups.values()) {
    if (g.length === 2) pairs.push(g);
    else singles.push(...g);
  }
  return { pairs, singles };
}

/**
 * Losuje pytania równo między kategoriami. Para wchodzi do sesji zawsze w całości,
 * a w obrębie kategorii pary i pytania pojedyncze pojawiają się na zmianę.
 */
export function pickQuestions(
  pool: readonly Question[],
  count: number,
  pairsOnly = false,
  rng: Rng = Math.random,
): Question[] {
  const { pairs, singles } = toUnits(pool);
  const queues = new Map<Category, Question[][]>();
  const add = (units: Question[][]) => {
    for (const u of units) queues.set(u[0].category, [...(queues.get(u[0].category) ?? []), u]);
  };
  add(shuffle(pairs, rng));
  const pairQueues = new Map(queues);
  queues.clear();
  if (!pairsOnly) add(shuffle(singles, rng).map((q) => [q]));

  const merged = new Map<Category, Question[][]>();
  for (const cat of shuffle([...new Set([...pairQueues.keys(), ...queues.keys()])], rng)) {
    const a = pairQueues.get(cat) ?? [];
    const b = queues.get(cat) ?? [];
    const out: Question[][] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (a[i]) out.push(a[i]);
      if (b[i]) out.push(b[i]);
    }
    merged.set(cat, out);
  }

  const picked: Question[] = [];
  const perCategory = new Map<Category, number>([...merged.keys()].map((c) => [c, 0]));
  while (picked.length < count) {
    // Następna jest kategoria, która ma dotąd najmniej pytań i jednostkę mieszczącą się w limicie.
    const room = count - picked.length;
    const next = [...merged.entries()]
      .filter(([, units]) => units.some((u) => u.length <= room))
      .sort(([a], [b]) => perCategory.get(a)! - perCategory.get(b)!)[0];
    if (!next) break;
    const [cat, units] = next;
    const [unit] = units.splice(
      units.findIndex((u) => u.length <= room),
      1,
    );
    picked.push(...unit);
    perCategory.set(cat, perCategory.get(cat)! + unit.length);
  }
  return picked;
}

/** Najmniejsza odległość między pytaniami tej samej pary; Infinity, gdy par nie ma. */
export function minPairGap(sequence: readonly Question[]): number {
  const seen = new Map<string, number>();
  let min = Infinity;
  sequence.forEach((q, i) => {
    if (!q.pairId) return;
    const prev = seen.get(q.pairId);
    if (prev === undefined) seen.set(q.pairId, i);
    else min = Math.min(min, i - prev);
  });
  return min;
}

/**
 * Układa sesję tak, by pytania jednej pary dzieliło co najmniej ~1/3 testu (do 10 pozycji).
 * Losuje układy i zostawia najlepszy, więc kolejność nie jest przewidywalna.
 */
export function spreadPairs(questions: readonly Question[], rng: Rng = Math.random): Question[] {
  const { pairs, singles } = toUnits(questions);
  const target = Math.min(10, Math.floor(questions.length / 3));
  let best: Question[] = [];
  let bestGap = -1;
  for (let attempt = 0; attempt < 60; attempt++) {
    const keyed: { q: Question; key: number }[] = singles.map((q) => ({ q, key: rng() }));
    for (const pair of pairs) {
      const [first, second] = shuffle(pair, rng);
      const start = rng() * 0.5;
      keyed.push({ q: first, key: start }, { q: second, key: start + 0.4 + rng() * 0.1 });
    }
    const sequence = keyed.sort((a, b) => a.key - b.key).map((k) => k.q);
    const gap = minPairGap(sequence);
    if (gap > bestGap) [best, bestGap] = [sequence, gap];
    if (gap >= target) break;
  }
  return best;
}

const SECONDS: Record<Question['type'], number> = {
  yn: 8,
  likert: 9,
  verbal_syn_ant: 20,
  logic: 60,
  figural: 45,
  // Urzędowy limit testu wiedzy: 40 pytań w 40 minut.
  knowledge: 60,
};

/** Standardowy czas sesji w sekundach, zaokrąglony w górę do pełnej minuty. */
export function standardTime(questions: readonly Question[], factor = 1): number {
  const sum = questions.reduce((s, q) => s + (q.timeLimitSec ?? SECONDS[q.type]), 0);
  return Math.max(60, Math.ceil((sum * factor) / 60) * 60);
}
