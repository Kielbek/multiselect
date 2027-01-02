import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isCorrect } from '../../core/logic/scoring';
import { CATEGORY_LABELS, PairResult, isGradable } from '../../core/models/question.model';
import { HistoryService } from '../../core/services/history.service';
import { PaywallService } from '../../core/services/paywall.service';
import {
  FREE_MISTAKE_PREVIEW,
  FREE_PAIR_PREVIEW,
  PlanService,
} from '../../core/services/plan.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { PAIR_STATUS, answerLabel, clock, plural, questionsLabel } from '../../shared/ui/format';
import { FigureCellComponent, FigureComponent } from '../../shared/ui/figure.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { ProOfferComponent } from '../../shared/components/pro-offer.component';
import STATS from '../../../content/stats.json';

type PairFilter = 'all' | 'contradiction' | 'tension' | 'consistent';
type TaskFilter = 'wrong' | 'all';

@Component({
  selector: 'app-report',
  imports: [
    DatePipe,
    RouterLink,
    ProOfferComponent,
    FigureComponent,
    FigureCellComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="page max-w-4xl space-y-5">
      @if (attempt(); as a) {
        <header class="flex flex-wrap items-end gap-4">
          <div class="mr-auto">
            <h1 class="text-2xl">Raport: {{ a.title }}</h1>
            <p class="text-muted mt-1 text-sm">
              {{ a.finishedAt | date: 'dd.MM.yyyy, HH:mm' }}, czas {{ duration() }}, odpowiedzi
              {{ given() }} z {{ a.questionIds.length }}
            </p>
          </div>
          @if (pro()) {
            <div class="no-print flex gap-2">
              <button type="button" class="btn" (click)="exportJson()">Zapisz JSON</button>
              <button type="button" class="btn" (click)="print()">Drukuj</button>
            </div>
          }
        </header>

        @if (selfReport()) {
          <dl class="panel max-sm:divide-line grid max-sm:divide-y sm:grid-cols-3 sm:gap-6">
            <div class="stat">
              <dt class="text-muted text-sm">Zgodność par kontrolnych</dt>
              <dd class="mt-1 text-3xl font-semibold">
                {{ a.report.index === null ? '—' : a.report.index + '%' }}
              </dd>
              <dd class="text-muted text-sm">{{ pairSummary() }}</dd>
            </div>
            <div class="stat">
              <dt class="text-muted text-sm">Zadania z kluczem</dt>
              <dd class="mt-1 text-3xl font-semibold">
                {{ a.gradable ? a.correct + ' / ' + a.gradable : '—' }}
              </dd>
              <dd class="text-muted text-sm">
                {{
                  a.timedOut
                    ? 'Bez odpowiedzi w limicie: ' + a.timedOut
                    : a.gradable
                      ? 'Wszystkie w limicie czasu'
                      : 'Brak takich zadań w sesji'
                }}
              </dd>
            </div>
            <div class="stat">
              <dt class="text-muted text-sm">Zdania zbyt idealne</dt>
              <dd class="mt-1 text-3xl font-semibold">
                {{
                  a.report.desirability.total
                    ? a.report.desirability.idealized + ' / ' + a.report.desirability.total
                    : '—'
                }}
              </dd>
              <dd class="text-muted text-sm">
                {{
                  !a.report.desirability.total
                    ? 'Brak takich zdań w sesji'
                    : a.report.desirability.idealized >= 2
                      ? 'Sporo potwierdzeń, sprawdź je'
                      : 'Potwierdzone jako prawdziwe'
                }}
              </dd>
            </div>
          </dl>
        } @else {
          <section class="block-lead grid gap-x-12 gap-y-6 md:grid-cols-[auto_1fr]">
            <div>
              <h2 class="text-lg">{{ isKnowledge() ? 'Punkty' : 'Poprawne odpowiedzi' }}</h2>
              <p class="mt-1 text-6xl leading-none font-bold tabular-nums">
                {{ a.correct }}<span class="text-3xl"> / {{ a.gradable }}</span>
              </p>
              @if (a.preset === 'knowledge-exam') {
                <p class="mt-3 max-w-60">
                  Test wiedzy nie ma progu, ale każdy punkt liczy się do rankingu.
                </p>
              }
            </div>
            @if (topics().length > 1) {
              <div>
                <h3>Wynik według tematów</h3>
                <ul class="mt-3 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                  @for (t of topics(); track t.name) {
                    <li>
                      <span class="flex justify-between gap-3">
                        <span>{{ t.name }}</span>
                        <span class="font-bold whitespace-nowrap tabular-nums"
                          >{{ t.ok }} / {{ t.all }}</span
                        >
                      </span>
                      <span
                        class="bg-sunken mt-1.5 block h-2 overflow-hidden rounded-full"
                        aria-hidden="true"
                        ><span
                          class="bg-series block h-full rounded-full print:[print-color-adjust:exact]"
                          [style.width.%]="(t.ok / t.all) * 100"
                        ></span
                      ></span>
                    </li>
                  }
                </ul>
              </div>
            }
          </section>
        }
        <p class="text-muted text-sm">
          To wynik treningowy. Nie przewiduje rezultatu badania i nie jest diagnozą psychologiczną.
        </p>

        @if (selfReport()) {
          <section class="panel" aria-labelledby="pairs-title">
            <h2 id="pairs-title" class="text-lg">Pary kontrolne</h2>
            @if (a.report.pairs.length) {
              @if (pro()) {
                <div class="tabs no-print mt-3" role="group" aria-label="Filtr par">
                  @for (f of pairFilters(); track f.id) {
                    <button
                      type="button"
                      class="tab"
                      [attr.aria-pressed]="pairFilter() === f.id"
                      (click)="pairFilter.set(f.id)"
                    >
                      {{ f.label }} ({{ f.count }})
                    </button>
                  }
                </div>
              }
              <ul class="divide-line divide-y">
                @for (p of visiblePairs(); track p.pairId) {
                  <li class="py-4">
                    <div class="flex flex-wrap items-center gap-2 text-sm">
                      <span class="tag" [class]="status[p.status].tone">{{
                        status[p.status].label
                      }}</span>
                      <span class="text-muted"
                        >{{ labels[p.category] }},
                        {{ p.rule === 'same' ? 'zdania o tym samym' : 'zdania przeciwne' }}</span
                      >
                    </div>
                    <dl class="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-[1fr_auto]">
                      <dt>{{ text(p.firstId) }}</dt>
                      <dd class="mb-2 font-medium sm:mb-0 sm:text-right">
                        {{ label(bank.get(p.firstId), p.firstValue) }}
                      </dd>
                      <dt>{{ text(p.secondId) }}</dt>
                      <dd class="font-medium sm:text-right">
                        {{ label(bank.get(p.secondId), p.secondValue) }}
                      </dd>
                    </dl>
                    @if (p.status !== 'consistent') {
                      <p class="text-muted mt-2 text-sm">{{ bank.get(p.firstId)?.explanation }}</p>
                    }
                  </li>
                } @empty {
                  <li class="text-muted py-4">Brak par w tej grupie.</li>
                }
              </ul>
              @if (hiddenPairs() > 0) {
                <p class="bg-sunken text-muted no-print mt-2 rounded-md p-4 text-sm">
                  W pełnym raporcie zobaczysz jeszcze {{ pairsLabel(hiddenPairs()) }}.
                </p>
              }
            } @else {
              <p class="text-muted mt-2">
                W tej sesji nie było kompletnej pary. Żeby ją porównać, odpowiedz na oba pytania.
              </p>
            }
          </section>

          @if (pro()) {
            <section class="panel" aria-labelledby="profile-title">
              <h2 id="profile-title" class="text-lg">Profil samoopisu</h2>
              <p class="text-muted mt-1 text-sm">
                Jak mocno opisujesz u siebie daną cechę. To opis Twoich odpowiedzi, a nie ocena.
              </p>
              <ul class="mt-4 space-y-3">
                @for (s of profile(); track s.category) {
                  <li class="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[13rem_1fr_3rem]">
                    <span class="text-sm">{{ labels[s.category] }}</span>
                    <span class="bg-sunken h-2.5 overflow-hidden rounded-full" aria-hidden="true"
                      ><span
                        class="bg-series block h-full rounded-full print:[print-color-adjust:exact]"
                        [style.width.%]="s.intensity"
                      ></span
                    ></span>
                    <span class="text-sm tabular-nums sm:text-right">{{ s.intensity }}%</span>
                  </li>
                } @empty {
                  <li class="text-muted">W tej sesji nie było pytań o cechy.</li>
                }
              </ul>
            </section>
          }
        }

        @if (tasks().length) {
          <section class="panel" aria-labelledby="tasks-title">
            <h2 id="tasks-title" class="text-lg">
              {{ pro() ? 'Zadania z kluczem' : 'Twoje błędy z wyjaśnieniem' }}
            </h2>
            @if (pro()) {
              <div class="tabs no-print mt-3" role="group" aria-label="Filtr zadań">
                <button
                  type="button"
                  class="tab"
                  [attr.aria-pressed]="taskFilter() === 'wrong'"
                  (click)="taskFilter.set('wrong')"
                >
                  Błędne ({{ wrongCount() }})
                </button>
                <button
                  type="button"
                  class="tab"
                  [attr.aria-pressed]="taskFilter() === 'all'"
                  (click)="taskFilter.set('all')"
                >
                  Wszystkie ({{ tasks().length }})
                </button>
              </div>
            }
            <ul class="divide-line divide-y">
              @for (t of visibleTasks(); track t.q.id) {
                <li class="py-4">
                  <p class="font-medium">{{ t.q.text }}</p>
                  @if (t.q.figure; as figure) {
                    <app-figure class="my-3 max-w-64" [figure]="figure" />
                  }
                  @if (t.q.optionFigures; as figures) {
                    <ul class="my-3 flex flex-wrap gap-2">
                      @for (f of figures; track $index) {
                        <li
                          class="w-16 rounded-md border p-1 text-center text-xs"
                          [class]="
                            $index === t.q.correctIndex
                              ? 'border-good text-good'
                              : $index === t.value
                                ? 'border-bad text-bad'
                                : 'border-line'
                          "
                        >
                          <app-figure-cell class="text-ink" [cell]="f" />{{ 'ABCDEF'[$index] }}
                        </li>
                      }
                    </ul>
                  }
                  <p class="mt-1 text-sm">
                    <span [class]="t.ok ? 'text-good' : 'text-bad'"
                      >{{ t.ok ? '✓' : '✕' }} {{ label(t.q, t.value) }}</span
                    >
                    @if (!t.ok) {
                      <span class="ml-3"
                        >Poprawna: <strong>{{ label(t.q, t.q.correctIndex!) }}</strong></span
                      >
                    }
                  </p>
                  <p class="text-muted mt-1 text-sm">{{ t.q.explanation }}</p>
                </li>
              } @empty {
                <li class="text-muted py-4">Bez błędów.</li>
              }
            </ul>
            @if (hiddenMistakes() > 0) {
              <p class="bg-sunken text-muted no-print mt-2 rounded-md p-4 text-sm">
                W pełnym raporcie zobaczysz jeszcze {{ mistakesLabel(hiddenMistakes()) }}.
              </p>
            }
          </section>
        }

        @if (!pro()) {
          <app-pro-offer class="no-print" heading="Co dalej w PRO" [text]="offer()">
            <ul class="space-y-2">
              @for (b of benefits; track b) {
                <li class="flex gap-2">
                  <span class="text-blue-200" aria-hidden="true">✓</span>{{ b }}
                </li>
              }
            </ul>
          </app-pro-offer>
        }

        <div class="no-print flex flex-wrap gap-3">
          @if (pro()) {
            @if (history.weak().length) {
              <button type="button" class="btn btn-primary" (click)="launcher.weak()">
                Ćwicz słabe kategorie
              </button>
            }
            @if (history.reviewIds().length) {
              <button type="button" class="btn" (click)="launcher.review()">Powtórz błędy</button>
            }
          } @else {
            <a routerLink="/testy" class="btn">Kolejne darmowe ćwiczenie</a>
          }
          <a routerLink="/pulpit" class="btn">Wróć na pulpit</a>
        </div>
      } @else {
        <app-empty art="folder">
          <h1 class="text-xl">Nie ma takiego raportu</h1>
          <p class="text-muted mt-2">
            Aplikacja przechowuje 20 ostatnich podejść w tej przeglądarce.
          </p>
          <a routerLink="/pulpit" class="btn btn-primary mt-4">Wróć na pulpit</a>
        </app-empty>
      }
    </div>
  `,
})
export class ReportComponent {
  protected readonly history = inject(HistoryService);
  protected readonly bank = inject(QuestionBankService);
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly paywall = inject(PaywallService);
  private readonly plan = inject(PlanService);

  /** Parametr trasy. */
  readonly id = input.required<string>();

  protected readonly labels = CATEGORY_LABELS;
  protected readonly status = PAIR_STATUS;
  protected readonly label = answerLabel;
  protected readonly pairFilter = signal<PairFilter>('all');
  protected readonly taskFilter = signal<TaskFilter>('wrong');

  protected readonly pro = computed(() => this.plan.can('fullReport'));
  protected readonly attempt = computed(() => this.history.attempt(this.id()));
  protected readonly given = computed(
    () => this.attempt()?.answers.filter((a) => a.value !== null).length ?? 0,
  );
  protected readonly duration = computed(() => {
    const a = this.attempt();
    return a ? clock(Math.round((a.finishedAt - a.startedAt) / 1000)) : '';
  });
  protected readonly pairSummary = computed(() => {
    const r = this.attempt()?.report;
    if (!r?.pairs.length) return 'Brak kompletnych par';
    return `Sprzeczności: ${r.contradictions}, napięcia: ${r.tensions}, pary: ${r.pairs.length}`;
  });

  protected readonly pairFilters = computed(() => {
    const pairs = this.attempt()?.report.pairs ?? [];
    const n = (s: PairResult['status']) => pairs.filter((p) => p.status === s).length;
    return [
      { id: 'all' as const, label: 'Wszystkie', count: pairs.length },
      { id: 'contradiction' as const, label: 'Sprzeczności', count: n('contradiction') },
      { id: 'tension' as const, label: 'Napięcia', count: n('tension') },
      { id: 'consistent' as const, label: 'Spójne', count: n('consistent') },
    ];
  });
  protected readonly visiblePairs = computed(() => {
    const pairs = this.attempt()?.report.pairs ?? [];
    if (!this.pro()) return pairs.slice(0, FREE_PAIR_PREVIEW);
    const f = this.pairFilter();
    return f === 'all' ? pairs : pairs.filter((p) => p.status === f);
  });
  protected readonly hiddenPairs = computed(() =>
    this.pro() ? 0 : Math.max(0, (this.attempt()?.report.pairs.length ?? 0) - FREE_PAIR_PREVIEW),
  );
  protected readonly profile = computed(
    () => this.attempt()?.report.profile.filter((p) => p.intensity !== null) ?? [],
  );

  protected readonly tasks = computed(() =>
    (this.attempt()?.answers ?? []).flatMap((a) => {
      const q = this.bank.get(a.questionId);
      return q && isGradable(q) ? [{ q, value: a.value, ok: isCorrect(q, a.value) }] : [];
    }),
  );
  /** Sesje z samych zadań nie mają par ani profilu, więc raport pokazuje tylko wynik. */
  protected readonly selfReport = computed(() => this.tasks().length < this.given());
  protected readonly isKnowledge = computed(
    () => this.tasks().length > 0 && this.tasks().every((t) => t.q.type === 'knowledge'),
  );
  /** Od najsłabszego tematu. */
  protected readonly topics = computed(() => {
    if (!this.isKnowledge()) return [];
    const map = new Map<string, { name: string; ok: number; all: number }>();
    for (const { q, ok } of this.tasks()) {
      const name = q.traits[0] ?? 'Inne';
      const t = map.get(name) ?? { name, ok: 0, all: 0 };
      map.set(name, { name, ok: t.ok + +ok, all: t.all + 1 });
    }
    return [...map.values()].sort((a, b) => a.ok / a.all - b.ok / b.all);
  });
  protected readonly wrongCount = computed(() => this.tasks().filter((t) => !t.ok).length);
  protected readonly visibleTasks = computed(() => {
    const wrong = this.tasks().filter((t) => !t.ok);
    if (!this.pro()) return wrong.slice(0, FREE_MISTAKE_PREVIEW);
    return this.taskFilter() === 'all' ? this.tasks() : wrong;
  });
  protected readonly hiddenMistakes = computed(() =>
    this.pro() ? 0 : Math.max(0, this.wrongCount() - FREE_MISTAKE_PREVIEW),
  );

  /** Zdanie dopasowane do wyniku. Bez straszenia i bez obietnicy, że PRO wystarczy do przyjęcia. */
  protected readonly offer = computed(() => {
    const weakest = this.topics()[0];
    const total = weakest && (STATS.topics as Record<string, number>)[weakest.name];
    if (weakest && total && weakest.ok < weakest.all)
      return `Najsłabszy temat w tej próbie: ${weakest.name}. Pełna baza ma na ten temat ${questionsLabel(total)}.`;
    return `Darmowy plan ma ${questionsLabel(STATS.free)}, a pełna baza ${questionsLabel(STATS.all)}.`;
  });
  protected readonly benefits = [
    'Wszystkie błędy z wyjaśnieniem i wszystkie pary kontrolne',
    'Powtórka błędów i ćwiczenie jednego tematu',
    'Próbny test wiedzy z nowymi pytaniami za każdym razem',
    'Symulacja 400 pytań i próbna rozmowa kwalifikacyjna',
  ];

  protected text(id: string): string {
    return this.bank.get(id)?.text ?? 'Pytanie z usuniętej paczki';
  }

  protected pairsLabel(n: number): string {
    return plural(n, 'parę', 'pary', 'par');
  }

  protected mistakesLabel(n: number): string {
    return plural(n, 'błąd', 'błędy', 'błędów');
  }

  protected print(): void {
    if (this.paywall.require('export')) window.print();
  }

  protected exportJson(): void {
    const a = this.attempt();
    if (!a || !this.paywall.require('export')) return;
    const data = {
      uwaga:
        'Wynik treningowy z aplikacji KursDoPolicji.pl. Nie jest wynikiem badania psychologicznego.',
      ...a,
      answers: a.answers.map((x) => ({
        ...x,
        text: this.text(x.questionId),
        label: answerLabel(this.bank.get(x.questionId), x.value),
      })),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `raport-${new Date(a.finishedAt).toISOString().slice(0, 10)}-${a.id}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
