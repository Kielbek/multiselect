import { Injectable, computed, inject, signal } from '@angular/core';
import { MASTERED, addDays, dailyPlan, dayKey, daysBetween, review, streak } from '../logic/study';
import {
  EMPTY_STUDY,
  Focus,
  StudyState,
  addDay,
  isDay,
  isStudy,
  mergeStudy,
} from '../logic/study-state';
import { TASK_CATEGORIES, Category } from '../models/question.model';
import { QuestionBankService } from './question-bank.service';
import { StorageService } from './storage.service';

export type { Focus } from '../logic/study-state';

const KEY = 'study';

/** Powtórki w odstępach, plan dnia i data testu. */
@Injectable({ providedIn: 'root' })
export class StudyService {
  private readonly storage = inject(StorageService);
  private readonly bank = inject(QuestionBankService);
  private readonly state = signal<StudyState>(this.storage.read(KEY, EMPTY_STUDY, isStudy));
  /** Odświeżany przy wejściu na pulpit, żeby karta otwarta przez noc pokazała nowy dzień. */
  private readonly today = signal(dayKey(new Date()));

  readonly snapshot = this.state.asReadonly();
  readonly exam = computed(() => this.state().exam);
  readonly focus = computed<Focus>(() => this.state().focus ?? 'all');
  private readonly categories = computed<Category[]>(() =>
    TASK_CATEGORIES.filter(
      (c) => this.focus() === 'all' || (this.focus() === 'knowledge') === (c === 'knowledge'),
    ),
  );
  private readonly pool = computed(() =>
    this.bank.accessible().filter((q) => this.categories().includes(q.category)),
  );
  readonly daysLeft = computed(() => {
    const exam = this.exam();
    return exam && exam >= this.today() ? daysBetween(this.today(), exam) : null;
  });
  readonly streak = computed(() => streak(this.state().days, this.today()));
  readonly doneToday = computed(() => this.state().days.includes(this.today()));
  readonly plan = computed(() => {
    const { cards, exam, started } = this.state();
    const used = started.day === this.today() ? started.count : 0;
    return dailyPlan(this.pool(), cards, this.today(), exam, used, this.weakFirst());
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
    return this.categories().map((category) => {
      const all = this.pool().filter((q) => q.category === category);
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
      const seen = this.pool().filter((q) => q.category === c && cards[q.id]);
      return seen.length ? seen.reduce((s, q) => s + cards[q.id].level, 0) / seen.length : 0;
    };
    return [...this.categories()].sort((a, b) => level(a) - level(b));
  });

  refreshDay(): void {
    this.today.set(dayKey(new Date()));
  }

  setFocus(focus: Focus): void {
    this.save({ ...this.state(), focus, setAt: Date.now() });
  }

  setExam(day: string | null): void {
    const exam = isDay(day) ? day : null;
    if (exam !== this.exam()) this.save({ ...this.state(), exam, setAt: Date.now() });
  }

  /** Wywołuje silnik po każdej sesji, z wynikami zadań, które mają klucz. */
  record(right: readonly string[], wrong: readonly string[]): void {
    this.refreshDay();
    const today = this.today();
    const s = this.state();
    const cards = { ...s.cards };
    const fresh = [...right, ...wrong].filter((id) => !cards[id]).length;
    const t = Date.now();
    const rate = (id: string, ok: boolean) => {
      const next = review(cards[id], ok, today, s.exam);
      if (next !== cards[id]) cards[id] = { ...next, t };
    };
    for (const id of right) rate(id, true);
    for (const id of wrong) rate(id, false);
    this.save({
      ...s,
      cards,
      days: addDay(s.days, today),
      started: {
        day: today,
        count: (s.started.day === today ? s.started.count : 0) + fresh,
      },
    });
  }

  clear(): void {
    const { exam, focus, setAt } = this.state();
    this.save({ ...EMPTY_STUDY, exam, focus, setAt, clearedAt: Date.now() });
  }

  /** Dołącza postęp z innego urządzenia. */
  merge(other: StudyState): void {
    this.replace(mergeStudy(this.state(), other));
  }
  replace(next: StudyState): void {
    if (JSON.stringify(next) !== JSON.stringify(this.state())) this.save(next);
  }

  private save(next: StudyState): void {
    this.state.set(next);
    this.storage.write(KEY, next);
  }
}
