import { CATEGORIES, Category, Question, TASK_CATEGORIES } from '../models/question.model';
import { Rng, shuffle } from './sampling';

/** Odstępy powtórek w dniach. Poziom rośnie po poprawnej odpowiedzi, a błąd cofa do zera. */
export const INTERVALS = [0, 1, 3, 7, 14, 30] as const;
/** Od tego poziomu zadanie uznajemy za opanowane. */
export const MASTERED = 3;
export const DEFAULT_NEW = 10;
const MAX_SESSION = 30;

export interface Card {
  level: number;
  /** Dzień powtórki, RRRR-MM-DD czasu lokalnego. */
  due: string;
  /** Kiedy ostatnio oceniono, w milisekundach. Potrzebne przy łączeniu urządzeń. */
  t?: number;
}
export type Cards = Record<string, Card>;

export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number): string =>
  new Date(utc(day) + n * 86_400_000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string): number =>
  Math.round((utc(to) - utc(from)) / 86_400_000);

/** Kolejny termin. Powtórka nigdy nie wypada później niż dzień przed testem. */
export function review(
  card: Card | undefined,
  correct: boolean,
  today: string,
  exam: string | null,
): Card {
  if (!correct) return { level: 0, due: today };
  // Poprawna odpowiedź przed terminem nie przyspiesza awansu, bo nie sprawdza pamięci.
  if (card && card.due > today) return card;
  const level = Math.min((card?.level ?? 0) + 1, INTERVALS.length - 1);
  let due = addDays(today, INTERVALS[level]);
  if (exam && exam > today && due >= exam) {
    const eve = addDays(exam, -1);
    due = eve > today ? eve : exam;
  }
  return { level, due };
}

/** Ile nowych zadań dziś, żeby zdążyć przed testem. Ostatnie 3 dni są tylko na powtórki. */
export function newQuota(unseen: number, today: string, exam: string | null): number {
  if (!exam || exam <= today) return Math.min(unseen, DEFAULT_NEW);
  const days = daysBetween(today, exam) - 3;
  return days <= 0 ? 0 : Math.min(unseen, 20, Math.max(5, Math.ceil(unseen / days)));
}

export interface DailyPlan {
  due: string[];
  fresh: string[];
  ids: string[];
}

/** Zaległe powtórki, a potem nowe zadania na zmianę z różnych kategorii, od najsłabszej. */
export function dailyPlan(
  pool: readonly Question[],
  cards: Cards,
  today: string,
  exam: string | null,
  /** Ile nowych zadań już dziś zaczęto. */
  startedToday = 0,
  weakFirst: readonly Category[] = [],
  rng: Rng = Math.random,
): DailyPlan {
  const tasks = pool.filter((q) => TASK_CATEGORIES.includes(q.category));
  const due = tasks
    .filter((q) => cards[q.id] && cards[q.id].due <= today)
    .sort((a, b) => cards[a.id].due.localeCompare(cards[b.id].due))
    .map((q) => q.id);
  const unseen = tasks.filter((q) => !cards[q.id]);
  const quota = Math.max(0, newQuota(unseen.length + startedToday, today, exam) - startedToday);
  const order = [...new Set([...weakFirst, ...CATEGORIES])];
  const queues = order
    .map((c) =>
      shuffle(
        unseen.filter((q) => q.category === c),
        rng,
      ),
    )
    .filter((q) => q.length);
  const fresh: string[] = [];
  while (fresh.length < quota && queues.some((q) => q.length))
    for (const q of queues) {
      const next = q.pop();
      if (next && fresh.length < quota) fresh.push(next.id);
    }
  // Liczby na pulpicie dotyczą tej samej sesji, więc obie części mieszczą się w limicie.
  const reviews = due.slice(0, MAX_SESSION);
  const added = fresh.slice(0, MAX_SESSION - reviews.length);
  return { due: reviews, fresh: added, ids: [...reviews, ...added] };
}

/** Dni nauki z rzędu. Dzisiejszy brak nie przerywa serii przed końcem dnia. */
export function streak(days: readonly string[], today: string): number {
  const done = new Set(days);
  let day = done.has(today) ? today : addDays(today, -1);
  let n = 0;
  for (; done.has(day); day = addDays(day, -1)) n++;
  return n;
}
