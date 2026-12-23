import { CATEGORIES, Category, Question, QuestionType } from '../models/question.model';

export interface ValidationResult {
  valid: Question[];
  errors: string[];
  warnings: string[];
}

const TYPES: QuestionType[] = ['yn', 'likert', 'verbal_syn_ant', 'logic'];
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText);
export const normalizeText = (s: string): string =>
  s
    .toLocaleLowerCase('pl')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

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
    if (category === 'verbal' || category === 'logic')
      return 'typ yn/likert nie pasuje do kategorii verbal/logic';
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
  } else {
    if (category !== (type === 'logic' ? 'logic' : 'verbal'))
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
  const texts = new Set(existing.map((q) => normalizeText(q.text)));
  const takenPairs = new Set(existing.flatMap((q) => (q.pairId ? [q.pairId] : [])));
  const accepted: Question[] = [];

  list.forEach((item, i) => {
    const parsed = parseQuestion(item);
    const label = `Rekord ${i + 1}`;
    if (typeof parsed === 'string') {
      errors.push(`${label}: ${parsed}.`);
      return;
    }
    const key = normalizeText(parsed.text);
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
