import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isCorrect } from '../../core/logic/scoring';
import { CATEGORY_LABELS, PairResult, isGradable } from '../../core/models/question.model';
import { HistoryService } from '../../core/services/history.service';
import { PaywallService } from '../../core/services/paywall.service';
import { FREE_PAIR_PREVIEW, PlanService } from '../../core/services/plan.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { PAIR_STATUS, answerLabel, clock, plural } from '../../shared/ui/format';
import { FigureCellComponent, FigureComponent } from '../../shared/ui/figure.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { ProBadgeComponent } from '../../shared/ui/pro-badge.component';

type PairFilter = 'all' | 'contradiction' | 'tension' | 'consistent';
type TaskFilter = 'wrong' | 'all';

@Component({
  selector: 'app-report',
  imports: [
    DatePipe,
    RouterLink,
    ProBadgeComponent,
    FigureComponent,
    FigureCellComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="page max-w-4xl space-y-10">
      @if (attempt(); as a) {
        <header class="flex flex-wrap items-end gap-4">
          <div class="mr-auto">
            <h1 class="text-2xl">Raport: {{ a.title }}</h1>
            <p class="text-muted mt-1 text-sm">
              {{ a.finishedAt | date: 'dd.MM.yyyy, HH:mm' }}, czas {{ duration() }}, odpowiedzi
              {{ given() }} z {{ a.questionIds.length }}
            </p>
          </div>
          <div class="no-print flex gap-2">
            <button type="button" class="btn" (click)="exportJson()">
              Zapisz JSON
              @if (!pro()) {
                <app-pro-badge [locked]="true" />
              }
            </button>
            <button type="button" class="btn" (click)="print()">
              Drukuj
              @if (!pro()) {
                <app-pro-badge [locked]="true" />
              }
            </button>
          </div>
        </header>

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
        <p class="text-muted text-sm">
          To wynik treningowy. Nie przewiduje rezultatu badania i nie jest diagnozą psychologiczną.
        </p>

        <section class="panel" aria-labelledby="pairs-title">
          <h2 id="pairs-title" class="text-lg">Pary kontrolne</h2>
          @if (a.report.pairs.length) {
            @if (pro()) {
              <div
                class="no-print border-line mt-2 flex flex-wrap border-b"
                role="group"
                aria-label="Filtr par"
              >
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
              <div class="bg-sunken no-print mt-2 flex flex-wrap items-center gap-4 rounded-md p-4">
                <p class="mr-auto text-sm">
                  W pełnym raporcie zobaczysz jeszcze {{ pairsLabel(hiddenPairs()) }}.
                </p>
                <button type="button" class="btn" (click)="paywall.open('fullReport')">
                  Pełny raport <app-pro-badge [locked]="true" />
                </button>
              </div>
            }
          } @else {
            <p class="text-muted mt-2">
              W tej sesji nie było kompletnej pary. Żeby ją porównać, odpowiedz na oba pytania.
            </p>
          }
        </section>

        <section class="panel" aria-labelledby="profile-title">
          <h2 id="profile-title" class="flex items-center gap-2 text-lg">
            Profil samoopisu
            @if (!pro()) {
              <app-pro-badge [locked]="true" />
            }
          </h2>
          @if (pro()) {
            <p class="text-muted mt-1 text-sm">
              Jak mocno opisujesz u siebie daną cechę. To opis Twoich odpowiedzi, a nie ocena.
            </p>
            <ul class="mt-4 space-y-3">
              @for (s of profile(); track s.category) {
                <li class="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[13rem_1fr_3rem]">
                  <span class="text-sm">{{ labels[s.category] }}</span>
                  <span class="bg-sunken h-2.5 rounded-r" aria-hidden="true"
                    ><span
                      class="bg-series block h-full rounded-r print:[print-color-adjust:exact]"
                      [style.width.%]="s.intensity"
                    ></span
                  ></span>
                  <span class="text-sm tabular-nums sm:text-right">{{ s.intensity }}%</span>
                </li>
              } @empty {
                <li class="text-muted">W tej sesji nie było pytań o cechy.</li>
              }
            </ul>
          } @else {
            <p class="text-muted mt-1 text-sm">Zestawienie odpowiedzi w pięciu obszarach.</p>
            <button type="button" class="btn mt-4" (click)="paywall.open('fullReport')">
              Zobacz, co obejmuje PRO
            </button>
          }
        </section>

        @if (tasks().length) {
          <section class="panel" aria-labelledby="tasks-title">
            <h2 id="tasks-title" class="flex items-center gap-2 text-lg">
              Zadania z kluczem
              @if (!pro()) {
                <app-pro-badge [locked]="true" />
              }
            </h2>
            @if (pro()) {
              <div
                class="no-print border-line mt-2 flex border-b"
                role="group"
                aria-label="Filtr zadań"
              >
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
                            class="w-16 border p-1 text-center text-xs"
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
            } @else {
              <p class="text-muted mt-1 text-sm">
                Lista odpowiedzi z wyjaśnieniami. Błędy: {{ wrongCount() }}.
              </p>
            }
          </section>
        }

        <div class="no-print flex flex-wrap gap-3">
          @if (history.weak().length) {
            <button type="button" class="btn btn-primary" (click)="launcher.weak()">
              Ćwicz słabe kategorie
              @if (!pro()) {
                <app-pro-badge [locked]="true" />
              }
            </button>
          }
          @if (history.reviewIds().length) {
            <button type="button" class="btn" (click)="launcher.review()">
              Powtórz błędy
              @if (!pro()) {
                <app-pro-badge [locked]="true" />
              }
            </button>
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
  protected readonly wrongCount = computed(() => this.tasks().filter((t) => !t.ok).length);
  protected readonly visibleTasks = computed(() =>
    this.taskFilter() === 'all' ? this.tasks() : this.tasks().filter((t) => !t.ok),
  );

  protected text(id: string): string {
    return this.bank.get(id)?.text ?? 'Pytanie z usuniętej paczki';
  }

  protected pairsLabel(n: number): string {
    return plural(n, 'parę', 'pary', 'par');
  }

  protected print(): void {
    if (this.paywall.require('export')) window.print();
  }

  protected exportJson(): void {
    const a = this.attempt();
    if (!a || !this.paywall.require('export')) return;
    const data = {
      uwaga:
        'Wynik treningowy z aplikacji MultiSelect Trainer PRO. Nie jest wynikiem badania psychologicznego.',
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
