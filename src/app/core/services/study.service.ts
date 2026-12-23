import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Cards,
  MASTERED,
  addDays,
  dailyPlan,
  dayKey,
  daysBetween,
  review,
  streak,
} from '../logic/study';
import { TASK_CATEGORIES } from '../models/question.model';
import { QuestionBankService } from './question-bank.service';
import { StorageService } from './storage.service';

interface StudyState {
  cards: Cards;
  /** Dni, w których ukończono sesję. */
  days: string[];
  exam: string | null;
  /** Nowe zadania zaczęte danego dnia. */
  started: { day: string; count: number };
}
const KEY = 'study';
const EMPTY: StudyState = { cards: {}, days: [], exam: null, started: { day: '', count: 0 } };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isStudy(v: unknown): boolean {
  const s = v as StudyState | null;
  return (
    !!s &&
    typeof s.cards === 'object' &&
    s.cards !== null &&
    Object.values(s.cards).every((c) => Number.isInteger(c?.level) && DAY.test(c?.due)) &&
    Array.isArray(s.days) &&
    (s.exam === null || DAY.test(s.exam)) &&
    typeof s.started?.count === 'number'
  );
}

/** Powtórki w odstępach, plan dnia i data testu. */
@Injectable({ providedIn: 'root' })
export class StudyService {
  private readonly storage = inject(StorageService);
  private readonly bank = inject(QuestionBankService);
  private readonly state = signal<StudyState>(this.storage.read(KEY, EMPTY, isStudy));
  /** Odświeżany przy wejściu na pulpit, żeby karta otwarta przez noc pokazała nowy dzień. */
  private readonly today = signal(dayKey(new Date()));

  readonly exam = computed(() => this.state().exam);
  readonly daysLeft = computed(() => {
    const exam = this.exam();
    return exam && exam >= this.today() ? daysBetween(this.today(), exam) : null;
  });
  readonly streak = computed(() => streak(this.state().days, this.today()));
  readonly doneToday = computed(() => this.state().days.includes(this.today()));
  readonly plan = computed(() => {
    const { cards, exam, started } = this.state();
    const used = started.day === this.today() ? started.count : 0;
    return dailyPlan(this.bank.accessible(), cards, this.today(), exam, used, this.weakFirst());
  });
  /** Dwa tygodnie wokół dziś: co zrobione i kiedy test. */
  readonly calendar = computed(() => {
    const { days, exam } = this.state();
    const today = this.today();
    return Array.from({ length: 14 }, (_, i) => {
      const day = addDays(today, i - 6);
      return { day, done: days.includes(day), today: day === today, exam: day === exam };
    });
  });
  readonly progress = computed(() => {
    const { cards } = this.state();
    return TASK_CATEGORIES.map((category) => {
      const all = this.bank.accessible().filter((q) => q.category === category);
      return {
        category,
        total: all.length,
        seen: all.filter((q) => cards[q.id]).length,
        mastered: all.filter((q) => (cards[q.id]?.level ?? 0) >= MASTERED).length,
      };
    });
  });

  private readonly weakFirst = computed(() => {
    const { cards } = this.state();
    const level = (c: string) => {
      const seen = this.bank.accessible().filter((q) => q.category === c && cards[q.id]);
      return seen.length ? seen.reduce((s, q) => s + cards[q.id].level, 0) / seen.length : 0;
    };
    return [...TASK_CATEGORIES].sort((a, b) => level(a) - level(b));
  });

  refreshDay(): void {
    this.today.set(dayKey(new Date()));
  }

  setExam(day: string | null): void {
    this.save({ ...this.state(), exam: day && DAY.test(day) ? day : null });
  }

  /** Wywołuje silnik po każdej sesji, z wynikami zadań, które mają klucz. */
  record(right: readonly string[], wrong: readonly string[]): void {
    this.refreshDay();
    const today = this.today();
    const s = this.state();
    const cards = { ...s.cards };
    const fresh = [...right, ...wrong].filter((id) => !cards[id]).length;
    for (const id of right) cards[id] = review(cards[id], true, today, s.exam);
    for (const id of wrong) cards[id] = review(cards[id], false, today, s.exam);
    this.save({
      ...s,
      cards,
      days: s.days.includes(today) ? s.days : [...s.days, today].slice(-400),
      started: {
        day: today,
        count: (s.started.day === today ? s.started.count : 0) + fresh,
      },
    });
  }

  clear(): void {
    this.save({ ...EMPTY, exam: this.exam() });
  }

  private save(next: StudyState): void {
    this.state.set(next);
    this.storage.write(KEY, next);
  }
}
