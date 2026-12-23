import { Injectable, computed, inject, signal } from '@angular/core';
import { BILLING_CONFIG } from '../config/billing.config';
import { Feature, Tier, UserPlan } from '../models/question.model';
import { StorageService } from './storage.service';

const KEY = 'plan';
const FREE: UserPlan = { tier: 'free', source: 'none', expiresAt: null };

export const FEATURE_TIER: Record<Feature, Tier> = {
  dailyStudy: 'free',
  diagnostic: 'free',
  miniVerbal: 'free',
  miniFigural: 'free',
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
 * To bramki interfejsu: localStorage można zmienić w przeglądarce. Przy sprzedaży
 * płatne pytania musi wydawać serwer po sprawdzeniu uprawnienia (patrz README).
 */
@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly storage = inject(StorageService);
  private readonly billing = inject(BILLING_CONFIG);
  private readonly now = signal(Date.now());
  private readonly stored = signal<UserPlan>(this.storage.read(KEY, FREE, isPlan));
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Plan obowiązujący teraz: po upływie terminu wraca do FREE. */
  readonly plan = computed<UserPlan>(() => {
    const p = this.stored();
    if (p.tier === 'free') return FREE;
    if (p.source === 'demo' && !this.billing.demoEnabled) return FREE;
    return p.expiresAt !== null && p.expiresAt <= this.now() ? FREE : p;
  });
  readonly tier = computed<Tier>(() => this.plan().tier);
  readonly isPro = computed(() => this.tier() === 'pro');
  readonly isDemo = computed(() => this.plan().source === 'demo');
  readonly demoAvailable = this.billing.demoEnabled;
  readonly demoMinutes = this.billing.demoMinutes;

  constructor() {
    this.scheduleExpiry();
  }

  can(feature: Feature): boolean {
    return FEATURE_TIER[feature] === 'free' || this.isPro();
  }

  startDemo(): void {
    if (!this.billing.demoEnabled || this.plan().source === 'purchase') return;
    this.save({
      tier: 'pro',
      source: 'demo',
      expiresAt: Date.now() + this.billing.demoMinutes * 60_000,
    });
  }

  endDemo(): void {
    if (this.stored().source === 'demo') this.save(FREE);
  }

  /** Wywołuje wyłącznie BillingService po odpowiedzi serwera. */
  applyEntitlement(active: boolean, expiresAt: number | null): void {
    if (active) this.save({ tier: 'pro', source: 'purchase', expiresAt });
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
