import { AnswerValue, PairStatus, Question } from '../../core/models/question.model';

export const LIKERT = [
  'Zdecydowanie nie',
  'Raczej nie',
  'Trudno powiedzieć',
  'Raczej tak',
  'Zdecydowanie tak',
];

export interface Choice {
  value: AnswerValue;
  label: string;
}

export function choices(q: Question): Choice[] {
  if (q.type === 'yn')
    return [
      { value: 1, label: 'Tak' },
      { value: 0, label: 'Nie' },
    ];
  if (q.type === 'likert') return LIKERT.map((label, i) => ({ value: i + 1, label }));
  if (q.type === 'figural')
    return q.optionFigures!.map((_, value) => ({ value, label: `Figura ${'ABCDEF'[value]}` }));
  return q.options!.map((label, value) => ({ value, label }));
}

export function answerLabel(q: Question | undefined, value: AnswerValue | null): string {
  if (value === null) return 'Brak odpowiedzi';
  return (q && choices(q).find((c) => c.value === value)?.label) ?? '—';
}

export function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Odmiana: 1 pytanie, 2 pytania, 5 pytań. */
export function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 10;
  const t = n % 100;
  const word = n === 1 ? one : d >= 2 && d <= 4 && !(t >= 12 && t <= 14) ? few : many;
  return `${n} ${word}`;
}
export const questionsLabel = (n: number): string => plural(n, 'pytanie', 'pytania', 'pytań');

export const PAIR_STATUS: Record<PairStatus, { label: string; tone: string }> = {
  consistent: { label: '✓ Spójna', tone: 'text-good' },
  tension: { label: '~ Napięcie', tone: 'text-warn' },
  contradiction: { label: '✕ Sprzeczność', tone: 'text-bad' },
};

export const PRO_BENEFITS = [
  'Cała baza pytań i własne ustawienia treningu',
  'Próbne testy wiedzy z nowymi pytaniami, ćwiczenie po temacie i symulacje na czas',
  'Pełny raport par kontrolnych i powtórki błędów',
  'Próbna rozmowa kwalifikacyjna i eksport raportu',
];

export const daysTo = (n: number): string =>
  n === 0 ? 'Dziś' : n === 1 ? 'Jutro' : `Za ${plural(n, 'dzień', 'dni', 'dni')}`;
