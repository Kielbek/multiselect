import { Injectable, computed, inject, signal } from '@angular/core';
import { pickQuestions, spreadPairs, standardTime } from '../logic/sampling';
import { buildReport, comparePair, isCorrect } from '../logic/scoring';
import {
  PSYCH_CATEGORIES,
  Answer,
  AnswerValue,
  Attempt,
  Feature,
  PairResult,
  Question,
  SessionConfig,
  SessionPreset,
  isGradable,
} from '../models/question.model';
import { HistoryService } from './history.service';
import { PlanService } from './plan.service';
import { QuestionBankService } from './question-bank.service';
import { StorageService } from './storage.service';
import { StudyService } from './study.service';

interface SessionState {
  id: string;
  config: SessionConfig;
  questionIds: string[];
  index: number;
  answers: Record<string, Answer>;
  /** Zaznaczenie w egzaminie, jeszcze niezatwierdzone przyciskiem „Dalej”. */
  pending: AnswerValue | null;
  startedAt: number;
  questionStartedAt: number;
  deadline: number | null;
  questionDeadline: number | null;
}

export type StartResult =
  { ok: true } | { ok: false; reason: 'locked'; feature: Feature } | { ok: false; reason: 'empty' };

const KEY = 'session';

const PRESET_FEATURE: Record<SessionPreset, Feature> = {
  diagnostic: 'diagnostic',
  'mini-verbal': 'miniVerbal',
  'mini-figural': 'miniFigural',
  'mini-knowledge': 'miniKnowledge',
  'knowledge-exam': 'knowledgeExam',
  'pair-preview': 'pairPreview',
  custom: 'fullBank',
  review: 'mistakeReview',
  weak: 'mistakeReview',
  daily: 'dailyStudy',
};

/**
 * Warunki jak w naborze: 40 pytań, 40 minut, dowolna kolejność.
 * FREE ma dokładnie 40 pytań z wiedzy, więc dostaje zawsze ten sam zestaw. PRO losuje z całej bazy.
 */
export const KNOWLEDGE_EXAM = {
  preset: 'knowledge-exam',
  title: 'Próbny test wiedzy',
  mode: 'exam',
  count: 40,
  categories: ['knowledge'],
  freeOrder: true,
  timeFactor: 1,
} satisfies SessionConfig;

/** Szablony darmowe mają stałe ustawienia, żeby bramki nie dało się obejść dużą liczbą pytań. */
export const FREE_PRESETS = {
  'knowledge-exam': KNOWLEDGE_EXAM,
  diagnostic: {
    preset: 'diagnostic',
    title: 'Próbny test MultiSelect',
    mode: 'exam',
    count: 24,
    categories: PSYCH_CATEGORIES,
    timeFactor: 1,
  },
  'mini-verbal': {
    preset: 'mini-verbal',
    title: 'Zadania językowe',
    mode: 'learn',
    count: 10,
    categories: ['verbal'],
    timeFactor: null,
  },
  'mini-figural': {
    preset: 'mini-figural',
    title: 'Zadania graficzne',
    mode: 'learn',
    count: 10,
    categories: ['figural'],
    timeFactor: null,
  },
  'mini-knowledge': {
    preset: 'mini-knowledge',
    title: 'Test wiedzy, próbka',
    mode: 'learn',
    count: 10,
    categories: ['knowledge'],
    timeFactor: null,
  },
  'pair-preview': {
    preset: 'pair-preview',
    title: 'Podgląd par kontrolnych',
    mode: 'learn',
    count: 10,
    pairsOnly: true,
    timeFactor: null,
  },
} satisfies Partial<Record<SessionPreset, SessionConfig>>;

@Injectable({ providedIn: 'root' })
export class TestEngineService {
  private readonly bank = inject(QuestionBankService);
  private readonly plan = inject(PlanService);
  private readonly history = inject(HistoryService);
  private readonly study = inject(StudyService);
  private readonly storage = inject(StorageService);

  private readonly state = signal<SessionState | null>(null);
  private readonly now = signal(Date.now());
  private ticker: ReturnType<typeof setInterval> | undefined;

  readonly active = computed(() => this.state() !== null);
  readonly config = computed(() => this.state()?.config ?? null);
  readonly isExam = computed(() => this.config()?.mode === 'exam');
  readonly freeOrder = computed(() => !!this.config()?.freeOrder);
  private readonly requiresConfirmation = computed(() => this.isExam() && !this.freeOrder());
  readonly index = computed(() => this.state()?.index ?? 0);
  readonly total = computed(() => this.state()?.questionIds.length ?? 0);
  readonly answeredCount = computed(() => Object.keys(this.state()?.answers ?? {}).length);
  readonly current = computed<Question | null>(() => {
    const s = this.state();
    return s ? (this.bank.get(s.questionIds[s.index]) ?? null) : null;
  });
  private readonly saved = computed<Answer | null>(() => {
    const s = this.state();
    return s?.answers[s.questionIds[s.index]] ?? null;
  });
  /** Ostateczna odpowiedź na bieżące pytanie. Przy dowolnej kolejności można ją zmieniać do końca. */
  readonly answer = computed<Answer | null>(() => (this.freeOrder() ? null : this.saved()));
  readonly selected = computed<AnswerValue | null>(
    () => this.saved()?.value ?? this.state()?.pending ?? null,
  );
  /** Pytania egzaminu z zaznaczeniem, które mają już odpowiedź. */
  readonly map = computed(() => {
    const s = this.state();
    return s ? s.questionIds.map((id) => !!s.answers[id]) : [];
  });
  readonly isLast = computed(() => this.index() === this.total() - 1);
  readonly canGoBack = computed(() => (!this.isExam() || this.freeOrder()) && this.index() > 0);

  readonly secondsLeft = computed(() => this.left(this.state()?.deadline));
  readonly questionSecondsLeft = computed(() => this.left(this.state()?.questionDeadline));

  /** Tryb nauki: porównanie z wcześniejszą odpowiedzią z tej samej pary. */
  readonly currentPair = computed<PairResult | null>(() => {
    const s = this.state();
    const q = this.current();
    const mine = this.answer();
    if (!s || !q?.pairId || this.isExam() || mine?.value == null) return null;
    const partner = s.questionIds
      .map((id) => this.bank.get(id))
      .find((p) => p && p.pairId === q.pairId && p.id !== q.id);
    const other = partner && s.answers[partner.id];
    return partner && other?.value != null
      ? comparePair(partner, other.value, q, mine.value)
      : null;
  });

  /** Bramka działa także tutaj, więc nie da się jej ominąć samym interfejsem. */
  start(config: SessionConfig): StartResult {
    const feature = this.requiredFeature(config);
    if (!this.plan.can(feature)) return { ok: false, reason: 'locked', feature };

    const effective =
      config.preset in FREE_PRESETS
        ? FREE_PRESETS[config.preset as keyof typeof FREE_PRESETS]
        : config;
    const questions = this.draw(effective);
    if (!questions.length) return { ok: false, reason: 'empty' };

    const now = Date.now();
    this.now.set(now);
    this.state.set({
      id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      config: effective,
      questionIds: questions.map((q) => q.id),
      index: 0,
      answers: {},
      pending: null,
      startedAt: now,
      questionStartedAt: now,
      deadline:
        effective.timeFactor === null
          ? null
          : now + standardTime(questions, effective.timeFactor) * 1000,
      questionDeadline: this.questionDeadline(questions[0], effective, now),
    });
    this.persist();
    this.startTicker();
    return { ok: true };
  }

  requiredFeature(config: SessionConfig): Feature {
    return config.preset === 'custom' && config.mode === 'exam'
      ? 'examSimulation'
      : PRESET_FEATURE[config.preset];
  }

  /** Przywraca sesję przerwaną odświeżeniem strony. Czas egzaminu biegł dalej. */
  restore(): void {
    if (this.state()) return;
    const saved = this.storage.read<SessionState | null>(KEY, null, isSessionState);
    if (!saved) return;
    if (!saved.questionIds.every((id) => this.bank.get(id))) {
      this.storage.remove(KEY);
      return;
    }
    this.state.set(saved);
    this.startTicker();
    this.checkDeadlines();
  }

  /** Nauka: od razu zatwierdza. Egzamin: zaznacza, a zatwierdza dopiero „Dalej”. */
  select(value: AnswerValue): void {
    if (this.checkDeadlines()) return;
    const s = this.state();
    if (!s || this.answer()) return;
    if (this.requiresConfirmation()) this.state.set({ ...s, pending: value });
    else this.commit(value, false);
    this.persist();
  }

  /** Zwraca zakończone podejście, jeśli to było ostatnie pytanie. */
  next(): Attempt | null {
    if (this.checkDeadlines()) return this.finished();
    const s = this.state();
    if (!s) return null;
    if (this.requiresConfirmation()) {
      if (s.pending === null) return null;
      this.commit(s.pending, false);
    }
    return this.advance();
  }

  previous(): boolean {
    if (this.checkDeadlines()) return false;
    const s = this.state();
    if (!s || !this.canGoBack()) return false;
    this.moveTo(s, s.index - 1);
    return true;
  }

  /** Skok do pytania, tylko przy dowolnej kolejności. */
  goTo(index: number): void {
    if (this.checkDeadlines()) return;
    const s = this.state();
    if (!s || !this.freeOrder()) return;
    if (!Number.isInteger(index) || index < 0 || index >= s.questionIds.length) return;
    this.moveTo(s, index);
  }

  private moveTo(session: SessionState, index: number): void {
    this.state.set({ ...session, index, pending: null, questionStartedAt: Date.now() });
    this.persist();
  }

  finish(): Attempt | null {
    if (this.checkDeadlines()) return this.finished();
    const s = this.state();
    if (!s) return null;
    return this.finishSession(s);
  }

  abandon(): void {
    this.stopTicker();
    this.state.set(null);
    this.storage.remove(KEY);
  }

  /** Podejście zapisane na koniec sesji, także po upływie czasu. */
  readonly finished = signal<Attempt | null>(null);

  /** Zwraca true, gdy upłynął limit i akcja dotyczy już nieaktualnego pytania. */
  private checkDeadlines(): boolean {
    const now = Date.now();
    this.now.set(now);
    const s = this.state();
    if (!s) return false;
    if (s.deadline !== null && now >= s.deadline) {
      this.finishSession(s);
      return true;
    }

    if (s.questionDeadline !== null && now >= s.questionDeadline) {
      this.commit(s.pending, s.pending === null);
      this.advance();
      return true;
    }
    return false;
  }

  private draw(config: SessionConfig): Question[] {
    let pool = this.bank.filter({
      tier: this.plan.tier(),
      categories: config.categories,
      mode: config.mode,
    });
    if (config.questionIds) {
      const wanted = new Set(config.questionIds);
      const pairIds = new Set(
        pool.filter((q) => wanted.has(q.id) && q.pairId).map((q) => q.pairId),
      );
      pool = pool.filter((q) => wanted.has(q.id) || (q.pairId && pairIds.has(q.pairId)));
    }
    return spreadPairs(pickQuestions(pool, config.count, config.pairsOnly));
  }

  private questionDeadline(
    q: Question | undefined,
    config: SessionConfig,
    now: number,
  ): number | null {
    if (config.mode !== 'exam' || config.timeFactor === null || !q?.timeLimitSec) return null;
    return now + Math.round(q.timeLimitSec * config.timeFactor * 1000);
  }

  private commit(value: AnswerValue | null, timedOut: boolean): void {
    const s = this.state()!;
    const questionId = s.questionIds[s.index];
    const answer: Answer = { questionId, value, ms: Date.now() - s.questionStartedAt, timedOut };
    this.state.set({ ...s, pending: null, answers: { ...s.answers, [questionId]: answer } });
  }

  private advance(): Attempt | null {
    const s = this.state()!;
    if (s.index >= s.questionIds.length - 1) return this.complete();
    const now = Date.now();
    const index = s.index + 1;
    this.now.set(now);
    this.state.set({
      ...s,
      index,
      pending: null,
      questionStartedAt: now,
      questionDeadline: this.questionDeadline(this.bank.get(s.questionIds[index]), s.config, now),
    });
    this.persist();
    return null;
  }

  private finishSession(session: SessionState): Attempt | null {
    if (session.pending !== null) this.commit(session.pending, false);
    return this.complete();
  }

  private complete(): Attempt | null {
    const s = this.state()!;
    const answers = new Map(Object.entries(s.answers));
    this.abandon();
    if (!answers.size) return null;
    // Pytania bez odpowiedzi też liczą się do wyniku, tak jak na prawdziwym teście wiedzy.
    const skipped = s.config.freeOrder ? s.questionIds.filter((id) => !answers.has(id)) : [];
    for (const questionId of skipped)
      answers.set(questionId, { questionId, value: null, ms: 0, timedOut: false });

    const questions = s.questionIds.flatMap((id) => this.bank.get(id) ?? []);
    const report = buildReport(questions, answers);
    const graded = questions.filter((q) => isGradable(q) && answers.has(q.id));
    const right = graded.filter((q) => isCorrect(q, answers.get(q.id)!.value)).map((q) => q.id);
    const pairIds = (bad: boolean) =>
      report.pairs
        .filter((p) => (p.status === 'contradiction') === bad)
        .flatMap((p) => [p.firstId, p.secondId]);

    const attempt: Attempt = {
      id: s.id,
      title: s.config.title,
      preset: s.config.preset,
      mode: s.config.mode,
      startedAt: s.startedAt,
      finishedAt: s.deadline === null ? Date.now() : Math.min(Date.now(), s.deadline),
      questionIds: s.questionIds,
      answers: [...answers.values()],
      correct: right.length,
      gradable: graded.length,
      timedOut: [...answers.values()].filter((a) => a.timedOut).length,
      report,
    };
    // Pominięte nie trafiają do powtórek, bo nie wiadomo, czy kandydat je zna.
    const wrong = graded
      .map((q) => q.id)
      .filter((id) => !right.includes(id) && !skipped.includes(id));
    this.history.record(attempt, [...wrong, ...pairIds(true)], [...right, ...pairIds(false)]);
    this.study.record(right, wrong);
    this.finished.set(attempt);
    return attempt;
  }

  private left(deadline: number | null | undefined): number | null {
    return deadline == null ? null : Math.max(0, Math.ceil((deadline - this.now()) / 1000));
  }

  private startTicker(): void {
    this.stopTicker();
    this.finished.set(null);
    if (this.state()?.deadline !== null)
      this.ticker = setInterval(() => this.checkDeadlines(), 250);
  }

  private stopTicker(): void {
    clearInterval(this.ticker);
    this.ticker = undefined;
  }

  private persist(): void {
    this.storage.write(KEY, this.state());
  }
}

function isSessionState(v: unknown): boolean {
  const s = v as SessionState | null;
  return (
    !!s &&
    typeof s.id === 'string' &&
    Array.isArray(s.questionIds) &&
    Number.isInteger(s.index) &&
    s.index >= 0 &&
    s.index < s.questionIds.length &&
    typeof s.answers === 'object' &&
    typeof s.config?.mode === 'string'
  );
}
