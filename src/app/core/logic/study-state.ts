import { Card, Cards, dayKey } from './study';

/** Do czego kandydat się teraz uczy. */
export type Focus = 'all' | 'knowledge' | 'psych';

export interface StudyState {
  cards: Cards;
  /** Dni, w których ukończono sesję. */
  days: string[];
  exam: string | null;
  /** Brak oznacza wszystko. */
  focus?: Focus;
  /** Kiedy zmieniono datę testu lub zakres nauki, w milisekundach. */
  setAt?: number;
  /** Kiedy wyczyszczono postęp. */
  clearedAt?: number;
  /** Nowe zadania zaczęte danego dnia. */
  started: { day: string; count: number };
}

export const EMPTY_STUDY: StudyState = {
  cards: {},
  days: [],
  exam: null,
  started: { day: '', count: 0 },
};
const MAX_DAYS = 400;
const MAX_CARDS = 5000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (v: unknown): v is string => typeof v === 'string' && DAY.test(v);
const isTime = (v: unknown) => v === undefined || (Number.isFinite(v) && (v as number) >= 0);

export function isStudy(v: unknown): v is StudyState {
  const s = v as StudyState | null;
  if (!s || typeof s !== 'object' || typeof s.cards !== 'object' || !s.cards) return false;
  const cards = Object.entries(s.cards);
  return (
    cards.length <= MAX_CARDS &&
    cards.every(
      ([id, c]) => id.length <= 80 && Number.isInteger(c?.level) && isDay(c.due) && isTime(c.t),
    ) &&
    Array.isArray(s.days) &&
    s.days.length <= MAX_DAYS &&
    s.days.every(isDay) &&
    (s.exam === null || isDay(s.exam)) &&
    typeof s.started?.count === 'number' &&
    typeof s.started.day === 'string' &&
    s.started.day.length <= 10 &&
    (s.focus === undefined || ['all', 'knowledge', 'psych'].includes(s.focus)) &&
    isTime(s.setAt) &&
    isTime(s.clearedAt)
  );
}

export const addDay = (days: readonly string[], day: string): string[] =>
  [...new Set([...days, day])].sort().slice(-MAX_DAYS);

/** Usuwa to, co na innym urządzeniu wyczyszczono później. */
function afterClear(s: StudyState, clearedAt: number): StudyState {
  if (!clearedAt || (s.clearedAt ?? 0) >= clearedAt) return s;
  const day = dayKey(new Date(clearedAt));
  return {
    ...s,
    cards: Object.fromEntries(Object.entries(s.cards).filter(([, c]) => (c.t ?? 0) > clearedAt)),
    days: s.days.filter((d) => d > day),
    started: s.started.day > day ? s.started : { day: '', count: 0 },
  };
}

/** Wygrywa późniejsza odpowiedź, a gdy brak czasu, późniejszy termin powtórki. */
function newer(a: Card, b: Card): Card {
  const by = (a.t ?? 0) - (b.t ?? 0) || a.due.localeCompare(b.due) || a.level - b.level;
  return by >= 0 ? a : b;
}

/** Łączy postęp z dwóch urządzeń. Kolejność i powtarzanie nie zmieniają wyniku. */
export function mergeStudy(x: StudyState, y: StudyState): StudyState {
  const clearedAt = Math.max(x.clearedAt ?? 0, y.clearedAt ?? 0);
  const a = afterClear(x, clearedAt);
  const b = afterClear(y, clearedAt);
  const cards: Cards = { ...a.cards };
  for (const [id, card] of Object.entries(b.cards))
    cards[id] = Object.hasOwn(cards, id) ? newer(cards[id], card) : card;
  // Bez czasu zmiany ustawiona data jest ważniejsza niż jej brak.
  const rank = (s: StudyState) =>
    `${String(s.setAt ?? 0).padStart(15, '0')} ${s.exam ?? ''} ${s.focus ?? ''}`;
  const chosen = rank(a) >= rank(b) ? a : b;
  const started =
    a.started.day === b.started.day
      ? { day: a.started.day, count: Math.max(a.started.count, b.started.count) }
      : a.started.day > b.started.day
        ? a.started
        : b.started;
  return {
    // Stała kolejność, żeby ten sam postęp dawał ten sam zapis.
    cards: Object.fromEntries(Object.entries(cards).sort(([p], [q]) => (p < q ? -1 : 1))),
    days: [...new Set([...a.days, ...b.days])].sort().slice(-MAX_DAYS),
    exam: chosen.exam,
    ...(chosen.focus && { focus: chosen.focus }),
    ...(chosen.setAt && { setAt: chosen.setAt }),
    ...(clearedAt && { clearedAt }),
    started,
  };
}
