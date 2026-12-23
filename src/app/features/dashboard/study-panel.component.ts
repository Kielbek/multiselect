import { Component, inject } from '@angular/core';
import { CATEGORY_LABELS } from '../../core/models/question.model';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { StudyService } from '../../core/services/study.service';
import { dayKey } from '../../core/logic/study';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { plural } from '../../shared/ui/format';

@Component({
  selector: 'app-study-panel',
  imports: [EmptyStateComponent],
  host: { class: 'block' },
  template: `
    <section class="panel grid gap-8 lg:grid-cols-5" aria-labelledby="study-title">
      <div class="lg:col-span-3">
        <h2 id="study-title" class="text-2xl">Dzisiejsza nauka</h2>
        @if (study.plan().ids.length; as n) {
          <p class="text-muted mt-2">
            {{ tasks(n) }}, około {{ minutes(n) }} min.
            @if (study.plan().due.length) {
              Powtórki: {{ study.plan().due.length }}.
            }
            @if (study.plan().fresh.length) {
              Nowe: {{ study.plan().fresh.length }}.
            }
          </p>
          <button
            type="button"
            class="btn btn-primary mt-5 px-6 text-base max-sm:w-full"
            (click)="launcher.daily()"
          >
            {{ study.doneToday() ? 'Ucz się dalej' : 'Zacznij naukę' }}
          </button>
        } @else {
          <app-empty art="calendar">
            <p class="text-good font-medium">Na dziś wszystko zrobione. Wróć jutro.</p>
          </app-empty>
        }
        <div class="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4 text-sm">
          <label class="block">
            <span class="text-muted block">Data testu</span>
            <input
              type="date"
              class="field mt-1 w-44"
              [min]="today"
              [value]="study.exam() ?? ''"
              (change)="setExam($event)"
            />
          </label>
          <p class="pb-3">
            @if (study.daysLeft(); as left) {
              <strong>{{ days(left) }}</strong> do testu.
            } @else if (study.daysLeft() === 0) {
              <strong>Test jest dziś.</strong> Powodzenia!
            } @else {
              Podaj datę, a rozłożymy zadania na dni.
            }
            @if (study.streak() > 1) {
              Nauka z rzędu: <strong>{{ days(study.streak()) }}</strong>.
            }
          </p>
        </div>
      </div>
      <div class="lg:col-span-2">
        <h3>Opanowane zadania</h3>
        <ul class="mt-3 space-y-4">
          @for (p of study.progress(); track p.category) {
            <li>
              <div class="flex justify-between gap-3 text-sm">
                <span [id]="'p-' + p.category">{{ labels[p.category] }}</span>
                <span class="text-muted tabular-nums">{{ p.mastered }} z {{ p.total }}</span>
              </div>
              <div
                class="bg-sunken relative mt-1.5 h-2"
                role="progressbar"
                [attr.aria-labelledby]="'p-' + p.category"
                aria-valuemin="0"
                [attr.aria-valuemax]="p.total"
                [attr.aria-valuenow]="p.mastered"
              >
                <div
                  class="bg-line absolute inset-y-0 left-0"
                  [style.width.%]="share(p.seen, p.total)"
                ></div>
                <div
                  class="bg-series absolute inset-y-0 left-0"
                  [style.width.%]="share(p.mastered, p.total)"
                ></div>
              </div>
            </li>
          }
        </ul>
        <p class="text-muted mt-3 text-sm">
          Szary pasek to zadania rozpoczęte. Opanowane mają trzy poprawne odpowiedzi w odstępach.
        </p>
      </div>
    </section>
  `,
})
export class StudyPanelComponent {
  protected readonly study = inject(StudyService);
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly labels = CATEGORY_LABELS;
  protected readonly today = dayKey(new Date());

  constructor() {
    this.study.refreshDay();
  }

  protected tasks = (n: number) => plural(n, 'zadanie', 'zadania', 'zadań');
  protected days = (n: number) => plural(n, 'dzień', 'dni', 'dni');
  protected minutes = (n: number) => Math.max(1, Math.round((n * 45) / 60));
  protected share = (n: number, all: number) => (all ? (n / all) * 100 : 0);
  protected setExam(e: Event): void {
    this.study.setExam((e.target as HTMLInputElement).value || null);
  }
}
