import {
  CATEGORIES,
  Category,
  Figure,
  FigureCell,
  FigureShape,
  Question,
  QuestionType,
  SHAPE_KINDS,
  TASK_CATEGORIES,
} from '../models/question.model';

export interface ValidationResult {
  valid: Question[];
  errors: string[];
  warnings: string[];
}

const TYPES: QuestionType[] = ['yn', 'likert', 'verbal_syn_ant', 'logic', 'figural', 'knowledge'];
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText);
export const normalizeText = (s: string): string =>
  s
    .toLocaleLowerCase('pl')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const inRange = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && v >= min && v <= max;

function parseShape(raw: unknown): FigureShape | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as FigureShape;
  if (!SHAPE_KINDS.includes(r.kind)) return null;
  const shape: FigureShape = { kind: r.kind };
  for (const key of ['x', 'y', 'x2', 'y2', 'size'] as const) {
    if (r[key] === undefined) continue;
    if (!inRange(r[key], 0, 100)) return null;
    shape[key] = r[key];
  }
  if (r.rotate !== undefined) {
    if (!inRange(r.rotate, -360, 360)) return null;
    shape.rotate = r.rotate;
  }
  if (r.fill !== undefined) {
    if (!['none', 'gray', 'solid'].includes(r.fill)) return null;
    shape.fill = r.fill;
  }
  if (r.kind === 'line' && (shape.x2 === undefined || shape.y2 === undefined)) return null;
  if (r.kind === 'blocks') {
    const ok =
      Array.isArray(r.blocks) &&
      r.blocks.length > 0 &&
      r.blocks.length <= 9 &&
      r.blocks.every(
        (b) => Array.isArray(b) && b.length === 2 && b.every((n) => [0, 1, 2].includes(n)),
      );
    if (!ok) return null;
    shape.blocks = r.blocks;
  }
  return shape;
}

function parseCell(raw: unknown): FigureCell | null {
  if (!Array.isArray(raw) || raw.length > 24) return null;
  const shapes = raw.map(parseShape);
  return shapes.includes(null) ? null : (shapes as FigureCell);
}

function parseFigure(raw: unknown): Figure | null {
  const r = raw as Figure | null;
  if (typeof r !== 'object' || r === null || !Array.isArray(r.cells)) return null;
  const n = r.cells.length;
  const sizeOk =
    (r.layout === 'matrix' && n === 9) ||
    (r.layout === 'series' && n >= 3 && n <= 7) ||
    (r.layout === 'analogy' && n === 4) ||
    (r.layout === 'single' && n === 1);
  if (!sizeOk || r.cells.filter((c) => c === null).length !== (r.layout === 'single' ? 0 : 1))
    return null;
  const cells = r.cells.map((c) => (c === null ? null : parseCell(c)));
  // Błędna figura nie może udawać znaku zapytania.
  if (cells.some((c, i) => c === null && r.cells[i] !== null)) return null;
  return { layout: r.layout, cells };
}

/** Polecenia graficzne się powtarzają, więc o tożsamości decyduje też rysunek. */
const identity = (q: Question): string =>
  normalizeText(q.text) + (q.optionFigures ? JSON.stringify([q.figure, q.optionFigures]) : '');

/** Zwraca treść błędu albo rekord oczyszczony z nieznanych pól. */
function parseQuestion(raw: unknown): Question | string {
  if (typeof raw !== 'object' || raw === null) return 'rekord nie jest obiektem';
  const r = raw as Partial<Record<keyof Question, unknown>>;
  if (!isText(r.id)) return 'brak pola „id”';
  if (!TYPES.includes(r.type as QuestionType)) return `nieznany typ „${String(r.type)}”`;
  if (!CATEGORIES.includes(r.category as Category))
    return `nieznana kategoria „${String(r.category)}”`;
  if (!isText(r.text)) return 'brak pola „text”';
  if (!isText(r.explanation)) return 'brak pola „explanation”';
  if (r.tier !== undefined && r.tier !== 'free' && r.tier !== 'pro')
    return 'pole „tier” musi mieć wartość free albo pro';
  if (r.traits !== undefined && !isTextList(r.traits))
    return 'pole „traits” musi być listą tekstów';

  const type = r.type as QuestionType;
  const category = r.category as Category;
  const q: Question = {
    id: r.id.trim(),
    type,
    category,
    traits: (r.traits as string[] | undefined) ?? [],
    tier: (r.tier as 'free' | 'pro' | undefined) ?? 'pro',
    text: r.text.trim(),
    explanation: r.explanation.trim(),
  };

  if (type === 'yn' || type === 'likert') {
    if (TASK_CATEGORIES.includes(category)) return 'typ yn/likert nie pasuje do kategorii zadań';
    if (r.keyed !== 1 && r.keyed !== -1) return 'pole „keyed” musi mieć wartość 1 albo -1';
    q.keyed = r.keyed;
    if (r.desirability === true) q.desirability = true;
    if (r.pairId !== undefined || r.consistencyRule !== undefined) {
      if (!isText(r.pairId)) return '„consistencyRule” wymaga pola „pairId”';
      if (r.consistencyRule !== 'same' && r.consistencyRule !== 'opposite')
        return '„pairId” wymaga „consistencyRule” o wartości same albo opposite';
      q.pairId = r.pairId.trim();
      q.consistencyRule = r.consistencyRule;
    }
  } else if (type === 'figural') {
    if (category !== 'figural') return 'kategoria nie pasuje do typu zadania';
    const options = Array.isArray(r.optionFigures) ? r.optionFigures.map(parseCell) : [];
    if (options.length < 3 || options.length > 6 || options.includes(null))
      return 'pole „optionFigures” musi mieć od 3 do 6 poprawnych figur';
    if (new Set(options.map((o) => JSON.stringify(o))).size !== options.length)
      return 'figury w odpowiedziach się powtarzają';
    const ci = r.correctIndex;
    if (typeof ci !== 'number' || !Number.isInteger(ci) || ci < 0 || ci >= options.length)
      return '„correctIndex” wskazuje poza listę figur';
    if (r.pairId !== undefined) return 'pary kontrolne obsługują tylko typy yn i likert';
    if (r.figure !== undefined) {
      const figure = parseFigure(r.figure);
      if (!figure) return 'pole „figure” ma zły układ albo nieznany kształt';
      q.figure = figure;
    }
    q.optionFigures = options as FigureCell[];
    q.correctIndex = ci;
  } else {
    if (category !== (type === 'verbal_syn_ant' ? 'verbal' : type))
      return 'kategoria nie pasuje do typu zadania';
    if (!isTextList(r.options) || r.options.length < 2 || r.options.length > 6)
      return 'pole „options” musi mieć od 2 do 6 tekstów';
    if (new Set(r.options.map((o) => o.trim())).size !== r.options.length)
      return 'opcje odpowiedzi się powtarzają';
    const ci = r.correctIndex;
    if (typeof ci !== 'number' || !Number.isInteger(ci) || ci < 0 || ci >= r.options.length)
      return '„correctIndex” wskazuje poza listę opcji';
    if (r.pairId !== undefined) return 'pary kontrolne obsługują tylko typy yn i likert';
    q.options = r.options.map((o) => o.trim());
    q.correctIndex = ci;
  }

  if (r.hint !== undefined) {
    if (!isText(r.hint)) return 'pole „hint” musi być tekstem';
    q.hint = r.hint;
  }
  if (r.timeLimitSec !== undefined) {
    if (typeof r.timeLimitSec !== 'number' || !(r.timeLimitSec >= 3 && r.timeLimitSec <= 600))
      return '„timeLimitSec” musi mieścić się w zakresie 3–600';
    q.timeLimitSec = r.timeLimitSec;
  }
  if (r.modes !== undefined) {
    if (
      !Array.isArray(r.modes) ||
      !r.modes.length ||
      !r.modes.every((m) => m === 'learn' || m === 'exam')
    )
      return 'pole „modes” może zawierać tylko learn i exam';
    q.modes = r.modes;
  }
  return q;
}

/**
 * Sprawdza paczkę względem pytań już obecnych w bazie.
 * Błędne rekordy odpadają pojedynczo; niekompletna para zostaje jako zwykłe pytania.
 */
export function validateQuestions(
  raw: unknown,
  existing: Question[] = [],
  packId = 'pack',
): ValidationResult {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'object' && raw !== null
      ? (raw as { questions?: unknown }).questions
      : undefined;
  if (!Array.isArray(list)) {
    return {
      valid: [],
      errors: ['Plik musi zawierać tablicę pytań albo obiekt z polem „questions”.'],
      warnings: [],
    };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const ids = new Set(existing.map((q) => q.id));
  const texts = new Set(existing.map(identity));
  const takenPairs = new Set(existing.flatMap((q) => (q.pairId ? [q.pairId] : [])));
  const accepted: Question[] = [];

  list.forEach((item, i) => {
    const parsed = parseQuestion(item);
    const label = `Rekord ${i + 1}`;
    if (typeof parsed === 'string') {
      errors.push(`${label}: ${parsed}.`);
      return;
    }
    const key = identity(parsed);
    if (ids.has(parsed.id)) errors.push(`${label}: identyfikator „${parsed.id}” już istnieje.`);
    else if (texts.has(key)) errors.push(`${label}: pytanie o tej treści już jest w bazie.`);
    else {
      ids.add(parsed.id);
      texts.add(key);
      accepted.push(parsed);
    }
  });

  const groups = new Map<string, Question[]>();
  for (const q of accepted)
    if (q.pairId) groups.set(q.pairId, [...(groups.get(q.pairId) ?? []), q]);
  const valid = accepted.map((q) => {
    if (!q.pairId) return q;
    const group = groups.get(q.pairId)!;
    const ok =
      group.length === 2 &&
      group[0].consistencyRule === group[1].consistencyRule &&
      group[0].category === group[1].category;
    if (!ok) {
      if (group[0] === q)
        warnings.push(
          `Para „${q.pairId}”: potrzebne są dokładnie dwa pytania z tą samą regułą i kategorią. Pytania dodano bez pary.`,
        );
      const { pairId: _p, consistencyRule: _c, ...single } = q;
      return single;
    }
    // Ta sama nazwa pary w innej paczce nie może skleić obcych pytań.
    return takenPairs.has(q.pairId) ? { ...q, pairId: `${packId}:${q.pairId}` } : q;
  });
  return { valid, errors, warnings };
}
