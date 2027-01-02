import { Injectable, computed, inject, signal } from '@angular/core';
import { Feature, Tier, UserPlan } from '../models/question.model';
import { StorageService } from './storage.service';

const KEY = 'plan';
const DEMO_KEY = 'demoUsed';
export const DEMO_MINUTES = 60;
const FREE: UserPlan = { tier: 'free', source: 'none', expiresAt: null };

export const FEATURE_TIER: Record<Feature, Tier> = {
  dailyStudy: 'free',
  diagnostic: 'free',
  miniVerbal: 'free',
  miniFigural: 'free',
  miniKnowledge: 'free',
  knowledgeExam: 'free',
  pairPreview: 'free',
  fullBank: 'pro',
  examSimulation: 'pro',
  fullReport: 'pro',
  mistakeReview: 'pro',
  export: 'pro',
  interviewPrep: 'pro',
};

/** Ile par kontrolnych pokazuje raport w planie FREE. */
export const FREE_PAIR_PREVIEW = 2;
/** Ile błędów z wyjaśnieniem pokazuje raport w planie FREE. */
export const FREE_MISTAKE_PREVIEW = 3;

function isPlan(v: unknown): boolean {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as UserPlan;
  return (
    (p.tier === 'free' || p.tier === 'pro') &&
    ['none', 'demo', 'purchase'].includes(p.source) &&
    (p.expiresAt === null || typeof p.expiresAt === 'number')
  );
}

/**
 * Stan planu i bramki dostępu.
 *
 * To bramki interfejsu: localStorage można zmienić w przeglądarce. Pytań PRO pilnuje
 * serwer, który wydaje je dopiero po sprawdzeniu uprawnienia (server/worker.ts).
 */
@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly storage = inject(StorageService);
  private readonly demoUsed = signal(this.storage.read(DEMO_KEY, false));
  private readonly now = signal(Date.now());
  private readonly stored = signal<UserPlan>(this.storage.read(KEY, FREE, isPlan));
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Plan obowiązujący teraz: po upływie terminu wraca do FREE. */
  readonly plan = computed<UserPlan>(() => {
    const p = this.stored();
    if (p.tier === 'free') return FREE;
    return p.expiresAt !== null && p.expiresAt <= this.now() ? FREE : p;
  });
  readonly tier = computed<Tier>(() => this.plan().tier);
  readonly isPro = computed(() => this.tier() === 'pro');
  readonly isDemo = computed(() => this.plan().source === 'demo');
  /** Demo jest jednorazowe i nie daje pytań PRO, bo te wydaje tylko serwer. */
  readonly demoAvailable = computed(() => !this.demoUsed() && !this.isPro());

  constructor() {
    this.scheduleExpiry();
  }

  can(feature: Feature): boolean {
    return FEATURE_TIER[feature] === 'free' || this.isPro();
  }

  startDemo(): void {
    if (!this.demoAvailable()) return;
    this.demoUsed.set(true);
    this.storage.write(DEMO_KEY, true);
    this.save({
      tier: 'pro',
      source: 'demo',
      expiresAt: Date.now() + DEMO_MINUTES * 60_000,
    });
  }

  endDemo(): void {
    if (this.stored().source === 'demo') this.save(FREE);
  }

  /** Wywołuje wyłącznie AccountService po odpowiedzi serwera. */
  applyEntitlement(active: boolean): void {
    if (active) this.save({ tier: 'pro', source: 'purchase', expiresAt: null });
    else if (this.stored().source === 'purchase') this.save(FREE);
  }

  private save(plan: UserPlan): void {
    this.now.set(Date.now());
    this.stored.set(plan);
    this.storage.write(KEY, plan);
    this.scheduleExpiry();
  }

  private scheduleExpiry(): void {
    clearTimeout(this.timer);
    const { expiresAt } = this.stored();
    if (expiresAt === null) return;
    const left = expiresAt - Date.now();
    this.now.set(Date.now());
    // setTimeout przyjmuje najwyżej ~24,8 dnia, więc długie terminy sprawdzamy etapami.
    if (left > 0)
      this.timer = setTimeout(() => this.scheduleExpiry(), Math.min(left + 50, 86_400_000));
  }
}
