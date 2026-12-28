import { MainTestsComponent } from '../tests/main-tests.component';
import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS } from '../../core/models/question.model';
import { HistoryService } from '../../core/services/history.service';
import { PlanService } from '../../core/services/plan.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { StudyService } from '../../core/services/study.service';
import { TestEngineService } from '../../core/services/test-engine.service';
import { clock, questionsLabel } from '../../shared/ui/format';
import { ProBadgeComponent } from '../../shared/ui/pro-badge.component';
import { ArtComponent, EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { StudyPanelComponent } from './study-panel.component';
import { NextStepComponent } from './next-step.component';
import { RadarChartComponent } from '../../shared/ui/radar-chart.component';

@Component({
  selector: 'app-dashboard',
  imports: [
    MainTestsComponent,
    StudyPanelComponent,
    NextStepComponent,
    DatePipe,
    RouterLink,
    RadarChartComponent,
    ProBadgeComponent,
    ArtComponent,
  ],
  template: `
    <div class="page space-y-5">
      <h1 class="text-3xl">Pulpit</h1>
      @if (engine.active()) {
        <section
          class="bg-accent-soft flex flex-wrap items-center gap-4 rounded-lg p-4"
          aria-label="Trwająca sesja"
        >
          <p class="mr-auto">
            <strong>{{ engine.config()?.title }}</strong> czeka na pytaniu
            {{ engine.index() + 1 }} z {{ engine.total() }}.
            @if (engine.secondsLeft(); as left) {
              Pozostały czas: <span class="tabular-nums">{{ clock(left) }}</span>.
            }
          </p>
          <a routerLink="/sesja" class="btn btn-primary">Wróć do sesji</a>
        </section>
      }

      @if (launcher.message(); as message) {
        <p role="alert" class="bg-warn-soft text-warn rounded-md p-3 text-sm">{{ message }}</p>
      }

      <app-main-tests />
      <a
        routerLink="/testy"
        class="text-accent inline-flex min-h-11 items-center font-semibold hover:underline"
        >Wszystkie testy i ćwiczenia →</a
      >

      <app-study-panel [started]="history.attempts().length > 0" />

      @if (history.attempts().length) {
        <section class="panel grid gap-6 sm:grid-cols-2" aria-label="Twoje postępy">
          <div>
            <h2 class="font-semibold">Opanowane pytania w planie</h2>
            <p class="my-2 text-3xl font-bold tabular-nums">{{ mastery() }}%</p>
            <div class="bg-sunken h-2 overflow-hidden rounded-full">
              <div class="bg-accent h-full" [style.width.%]="mastery()"></div>
            </div>
          </div>
          <div>
            <h2 class="font-semibold">Wyniki próbnych testów wiedzy</h2>
            @if (recentScores().length) {
              <ol
                class="mt-2 flex h-16 items-end gap-2"
                aria-label="Punkty na 40 możliwych, od najstarszego wyniku"
              >
                @for (score of recentScores(); track $index) {
                  <li
                    class="flex h-full max-w-12 flex-1 flex-col justify-end text-center text-xs font-semibold"
                  >
                    {{ score
                    }}<span
                      class="bg-accent mt-1 min-h-0.5 rounded-t"
                      [style.height.%]="score * 1.65"
                    ></span>
                  </li>
                }
              </ol>
            } @else {
              <p class="text-muted mt-2 text-sm">
                Po pierwszym próbnym teście zobaczysz tu swoje wyniki.
              </p>
            }
          </div>
        </section>
        <div class="grid gap-5 lg:grid-cols-5">
          <section class="panel lg:col-span-3" aria-labelledby="radar-title">
            <h2 id="radar-title" class="text-lg">Wskaźnik treningowy</h2>
            <p class="text-muted mt-1 text-sm">
              Ostatnie podejścia, najwyżej pięć. Cechy: zgodność par kontrolnych. Język i logika:
              trafność.
            </p>
            <app-radar-chart class="mt-4 block" [levels]="history.levels()" />
            <details class="mt-2 text-sm">
              <summary class="text-accent py-2">Pokaż dane w tabeli</summary>
              <table class="w-full">
                <thead class="text-muted text-left">
                  <tr>
                    <th scope="col" class="py-1 font-medium">Kategoria</th>
                    <th scope="col" class="text-right font-medium">Wynik</th>
                    <th scope="col" class="text-right font-medium">Próba</th>
                  </tr>
                </thead>
                <tbody>
                  @for (l of history.levels(); track l.category) {
                    <tr class="border-line border-t">
                      <th scope="row" class="py-1.5 text-left font-normal">
                        {{ labels[l.category] }}
                      </th>
                      <td class="text-right tabular-nums">
                        {{ l.value === null ? 'brak danych' : l.value + '%' }}
                      </td>
                      <td class="text-muted text-right tabular-nums">
                        {{ l.sample }} {{ l.basis === 'accuracy' ? 'zad.' : 'par' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </details>
          </section>

          <section class="panel flex flex-col lg:col-span-2" aria-labelledby="weak-title">
            <h2 id="weak-title" class="text-lg">Słabe obszary</h2>
            @if (history.weak().length) {
              <ul class="mt-3 space-y-3">
                @for (l of history.weak(); track l.category) {
                  <li class="flex justify-between gap-3">
                    <span>{{ labels[l.category] }}</span>
                    <span class="text-muted whitespace-nowrap tabular-nums"
                      >{{ l.value }}% {{ l.basis === 'accuracy' ? 'trafnych' : 'zgodności' }}</span
                    >
                  </li>
                }
              </ul>
              <button type="button" class="btn btn-primary mt-5" (click)="launcher.weak()">
                Ćwicz słabe obszary
                @if (locked()) {
                  <app-pro-badge [locked]="true" />
                }
              </button>
            } @else {
              <app-art class="mt-3 w-48" name="sheet" />
              <p class="text-muted mt-3">
                Żaden zbadany obszar nie spadł poniżej 75%. To próg treningowy aplikacji, nie
                kryterium Policji.
              </p>
            }
            <div class="border-line mt-6 border-t pt-4">
              <h3 class="text-sm">Do powtórki</h3>
              <p class="text-muted mt-1 text-sm">{{ reviewLabel() }}</p>
              <a
                routerLink="/powtorki"
                class="text-accent mt-1 inline-flex min-h-11 items-center text-sm underline"
                >Zobacz listę</a
              >
            </div>
          </section>
        </div>
      }

      @if (history.attempts().length) {
        <section class="panel" aria-labelledby="history-title">
          <div class="flex items-center justify-between gap-4">
            <h2 id="history-title" class="text-lg">Historia podejść</h2>
            <button
              type="button"
              class="text-muted hover:text-ink min-h-11 text-sm underline"
              (click)="clear()"
            >
              Wyczyść
            </button>
          </div>
          <div class="relative overflow-x-auto">
            <table class="stack w-full text-sm">
              <thead class="text-muted text-left">
                <tr>
                  <th scope="col" class="py-2 pr-4 font-medium">Data</th>
                  <th scope="col" class="pr-4 font-medium">Sesja</th>
                  <th scope="col" class="pr-4 text-right font-medium">Zadania</th>
                  <th scope="col" class="pr-4 text-right font-medium">Zgodność par</th>
                  <th scope="col"><span class="sr-only">Raport</span></th>
                </tr>
              </thead>
              <tbody>
                @for (a of history.attempts(); track a.id) {
                  <tr class="border-line border-t">
                    <td class="py-2 pr-4 whitespace-nowrap tabular-nums">
                      {{ a.finishedAt | date: 'dd.MM.yyyy, HH:mm' }}
                    </td>
                    <td class="pr-4" data-l="Sesja">{{ a.title }}</td>
                    <td class="pr-4 text-right tabular-nums" data-l="Zadania">
                      {{ a.gradable ? a.correct + ' / ' + a.gradable : '—' }}
                    </td>
                    <td class="pr-4 text-right tabular-nums" data-l="Zgodność par">
                      {{ a.report.index === null ? '—' : a.report.index + '%' }}
                    </td>
                    <td class="text-right">
                      <a
                        [routerLink]="['/raport', a.id]"
                        class="text-accent inline-flex min-h-11 items-center underline"
                        >Raport</a
                      >
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
      <app-next-step />
    </div>
  `,
})
export class DashboardComponent {
  protected readonly history = inject(HistoryService);
  protected readonly engine = inject(TestEngineService);
  protected readonly launcher = inject(SessionLauncherService);
  private readonly plan = inject(PlanService);
  private readonly study = inject(StudyService);

  protected readonly labels = CATEGORY_LABELS;
  protected readonly clock = clock;
  protected readonly mastery = computed(() => {
    const groups = this.study.progress();
    const total = groups.reduce((sum, group) => sum + group.total, 0);
    const mastered = groups.reduce((sum, group) => sum + group.mastered, 0);
    return total ? Math.floor((100 * mastered) / total) : 0;
  });
  protected readonly recentScores = computed(() =>
    this.history
      .attempts()
      .filter((a) => a.preset === 'knowledge-exam')
      .slice(0, 7)
      .reverse()
      .map((a) => a.correct),
  );
  protected readonly locked = computed(() => !this.plan.isPro());
  protected readonly reviewLabel = computed(() => {
    const n = this.history.reviewIds().length;
    return n ? `${questionsLabel(n)} z błędów i oznaczeń.` : 'Lista jest pusta.';
  });

  protected clear(): void {
    if (
      confirm(
        'Usunąć historię podejść, błędy, oznaczenia „Do powtórki” i postęp nauki? Tego nie da się cofnąć.',
      )
    ) {
      this.history.clear();
      this.study.clear();
    }
  }
}
