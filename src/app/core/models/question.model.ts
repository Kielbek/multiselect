export type Tier = 'free' | 'pro';
export type QuestionType = 'yn' | 'likert' | 'verbal_syn_ant' | 'logic' | 'figural' | 'knowledge';
export type SessionMode = 'learn' | 'exam';

export const CATEGORIES = [
  'stability',
  'stress',
  'social',
  'work',
  'rules',
  'verbal',
  'logic',
  'figural',
  'knowledge',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  stability: 'Stabilność emocjonalna',
  stress: 'Działanie pod presją',
  social: 'Zachowania społeczne',
  work: 'Postawa w pracy',
  rules: 'Normy i uczciwość',
  verbal: 'Zadania językowe',
  logic: 'Zadania logiczne',
  figural: 'Zadania graficzne',
  knowledge: 'Test wiedzy',
};

/** Krótkie etykiety na osie wykresu i ciasne układy. */
export const CATEGORY_SHORT: Record<Category, string> = {
  stability: 'Stabilność',
  stress: 'Presja',
  social: 'Społeczne',
  work: 'Praca',
  rules: 'Normy',
  verbal: 'Język',
  logic: 'Logika',
  figural: 'Grafika',
  knowledge: 'Wiedza',
};

/** Kategorie z kluczem odpowiedzi. Pozostałe to samoopis. */
export const TASK_CATEGORIES: readonly Category[] = ['verbal', 'logic', 'figural', 'knowledge'];

/** Badanie psychologiczne. Test wiedzy to osobny etap naboru, więc nie miesza się z tymi pytaniami. */
export const PSYCH_CATEGORIES: Category[] = CATEGORIES.filter((c) => c !== 'knowledge');

export const SHAPE_KINDS = [
  'circle',
  'triangle',
  'square',
  'pentagon',
  'hexagon',
  'star',
  'cross',
  'arrow',
  'line',
  'blocks',
] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

/** Kształt na polu 100 × 100; x i y wskazują środek. */
export interface FigureShape {
  kind: ShapeKind;
  x?: number;
  y?: number;
  /** Promień kształtu. */
  size?: number;
  /** Obrót w stopniach, zgodnie z ruchem wskazówek zegara. */
  rotate?: number;
  fill?: 'none' | 'gray' | 'solid';
  /** Tylko `line`: drugi koniec. Pierwszy to x, y. */
  x2?: number;
  y2?: number;
  /** Tylko `blocks`: zajęte pola siatki 3 × 3 jako [kolumna, wiersz]. */
  blocks?: [number, number][];
}
export type FigureCell = FigureShape[];

/** matrix: 9 pól, series: 3–7, analogy: 4, single: 1. Pole null to znak zapytania. */
export interface Figure {
  layout: 'matrix' | 'series' | 'analogy' | 'single';
  cells: (FigureCell | null)[];
}

/**
 * `same`     – oba zdania mówią to samo, odpowiedzi powinny być zbliżone,
 * `opposite` – zdania się wykluczają, odpowiedzi powinny być przeciwne.
 */
export type ConsistencyRule = 'same' | 'opposite';

export interface Question {
  id: string;
  type: QuestionType;
  category: Category;
  /** Tagi cech, np. "kontrola impulsów". Służą do opisu, nie do punktacji. */
  traits: string[];
  tier: Tier;
  text: string;
  /** Tylko verbal_syn_ant i logic. */
  options?: string[];
  correctIndex?: number;
  /** Tylko figural. Bez `figure` zadanie polega na porównaniu samych odpowiedzi. */
  figure?: Figure;
  optionFigures?: FigureCell[];
  /** Tylko yn i likert: 1 = zgoda podnosi wynik cechy, -1 = obniża. */
  keyed?: 1 | -1;
  pairId?: string;
  consistencyRule?: ConsistencyRule;
  /** Zdanie zbyt idealne, by zwykle było prawdziwe (skala aprobaty społecznej). */
  desirability?: boolean;
  hint?: string;
  explanation: string;
  /** Limit czasu na pytanie w trybie egzaminu, w sekundach. */
  timeLimitSec?: number;
  /** Ograniczenie do wybranych trybów. Brak pola oznacza oba. */
  modes?: SessionMode[];
}

export interface QuestionPack {
  id: string;
  name: string;
  importedAt: number;
  questions: Question[];
}

export type SessionPreset =
  | 'diagnostic'
  | 'mini-verbal'
  | 'mini-figural'
  | 'mini-knowledge'
  | 'knowledge-exam'
  | 'pair-preview'
  | 'custom'
  | 'review'
  | 'weak'
  | 'daily';

export interface SessionConfig {
  preset: SessionPreset;
  title: string;
  mode: SessionMode;
  /** Docelowa liczba pytań; sesja będzie krótsza, gdy pula jest mniejsza. */
  count: number;
  categories?: Category[];
  /** Gdy podane, sesja używa wyłącznie tych pytań (i partnerów ich par). */
  questionIds?: string[];
  pairsOnly?: boolean;
  /** Egzamin, w którym można wracać do pytań i zmieniać odpowiedzi aż do końca czasu. */
  freeOrder?: boolean;
  /** Mnożnik czasu standardowego. null = bez limitu. */
  timeFactor: number | null;
}

/** yn: 1 = tak, 0 = nie · likert: 1–5 · verbal/logic: indeks opcji. */
export type AnswerValue = number;

export interface Answer {
  questionId: string;
  value: AnswerValue | null;
  ms: number;
  timedOut: boolean;
}

export type PairStatus = 'consistent' | 'tension' | 'contradiction';

export interface PairResult {
  pairId: string;
  category: Category;
  rule: ConsistencyRule;
  firstId: string;
  secondId: string;
  firstValue: AnswerValue;
  secondValue: AnswerValue;
  /** 0 = pełna zgodność, 1 = pełna sprzeczność. */
  delta: number;
  status: PairStatus;
}

export interface CategoryScore {
  category: Category;
  answered: number;
  /** Zadania z kluczem: trafne odpowiedzi. */
  correct: number;
  gradable: number;
  /** Natężenie cechy w samoopisie 0–100. Opis, nie ocena. */
  intensity: number | null;
  pairs: number;
  /** Suma (1 − delta) po parach. */
  pairAgreement: number;
}

export interface ConsistencyReport {
  pairs: PairResult[];
  /** 0–100, null gdy w sesji nie było kompletnej pary. */
  index: number | null;
  contradictions: number;
  tensions: number;
  desirability: { idealized: number; total: number };
  profile: CategoryScore[];
}

export interface Attempt {
  id: string;
  title: string;
  preset: SessionPreset;
  mode: SessionMode;
  startedAt: number;
  finishedAt: number;
  questionIds: string[];
  answers: Answer[];
  correct: number;
  gradable: number;
  timedOut: number;
  report: ConsistencyReport;
}

export type Feature =
  | 'dailyStudy'
  | 'diagnostic'
  | 'miniVerbal'
  | 'miniFigural'
  | 'miniKnowledge'
  | 'knowledgeExam'
  | 'pairPreview'
  | 'fullBank'
  | 'examSimulation'
  | 'fullReport'
  | 'mistakeReview'
  | 'export'
  | 'interviewPrep';

export interface UserPlan {
  tier: Tier;
  /** Skąd pochodzi dostęp PRO. */
  source: 'none' | 'demo' | 'purchase';
  /** Koniec dostępu (ms epoch); null = bezterminowo. */
  expiresAt: number | null;
}

export const isSelfReport = (q: Question): boolean => q.type === 'yn' || q.type === 'likert';
export const isGradable = (q: Question): boolean => !isSelfReport(q);
