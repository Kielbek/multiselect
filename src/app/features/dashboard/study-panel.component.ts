import { Component, inject } from '@angular/core';
import { CATEGORY_LABELS } from '../../core/models/question.model';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { StudyService } from '../../core/services/study.service';
import { dayKey } from '../../core/logic/study';
import { plural } from '../../shared/ui/format';

@Component({
  selector: 'app-study-panel',
  host: { class: 'block' },
  template: `
    <section class="block-navy grid gap-8 md:grid-cols-2" aria-labelledby="study-title">
      <div>
        <h2 id="study-title" class="text-lg">Dzisiejsza nauka</h2>
        @if (study.plan().ids.length; as n) {
          <p class="mt-1 text-5xl leading-none font-bold [font-stretch:78%] sm:text-6xl">
            {{ tasks(n) }}
          </p>
          <p class="text-muted mt-3">
            Około {{ minutes(n) }} min.
            @if (study.plan().due.length) {
              Powtórki: {{ study.plan().due.length }}.
            }
            @if (study.plan().fresh.length) {
              Nowe: {{ study.plan().fresh.length }}.
            }
          </p>
          <button
            type="button"
            class="btn btn-primary mt-6 px-6 text-base max-sm:w-full"
            (click)="launcher.daily()"
          >
            {{ study.doneToday() ? 'Ucz się dalej' : 'Zacznij naukę' }}
          </button>
        } @else {
          <p class="mt-1 text-5xl leading-none font-bold [font-stretch:78%]">Na dziś koniec</p>
          <p class="text-muted mt-3">Wszystko zrobione. Wróć jutro.</p>
        }
      </div>
      <div>
        <p class="text-lg font-bold [font-stretch:84%]">
          @if (study.daysLeft(); as left) {
            {{ days(left) }} do testu
          } @else if (study.daysLeft() === 0) {
            Test jest dziś. Powodzenia!
          } @else {
            Kiedy masz test?
          }
        </p>
        <ol class="mt-3 grid grid-cols-7 gap-1 text-sm tabular-nums">
          @for (d of study.calendar(); track d.day) {
            <li
              class="border-line grid h-11 place-items-center border"
              [class]="
                (d.done
                  ? 'bg-ink! text-page! font-bold '
                  : d.today || d.exam
                    ? ''
                    : 'text-muted ') +
                (d.today ? 'outline-ink outline-2 outline-offset-1 ' : '') +
                (d.exam ? 'border-ink! border-2! font-bold' : '')
              "
            >
              @if (d.exam) {
                <span class="sr-only">{{ +d.day.slice(8) }}</span>test
              } @else {
                <span
                  >{{ +d.day.slice(8)
                  }}<span class="sr-only"
                    >{{ d.today ? ', dziś' : '' }}{{ d.done ? ', nauka zrobiona' : '' }}</span
                  ></span
                >
              }
            </li>
          }
        </ol>
        <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <label class="flex items-center gap-3">
            Data testu
            <input
              type="date"
              class="field w-40"
              [min]="today"
              [value]="study.exam() ?? ''"
              (change)="setExam($event)"
            />
          </label>
          @if (study.streak() > 1) {
            <p>Nauka z rzędu: {{ days(study.streak()) }}</p>
          }
        </div>
      </div>
    </section>

    <section class="mt-9" aria-labelledby="mastered">
      <h2 id="mastered" class="text-lg">Opanowane zadania</h2>
      <ul class="mt-4 grid gap-x-10 gap-y-6 md:grid-cols-3">
        @for (p of study.progress(); track p.category) {
          <li>
            <div class="flex justify-between gap-3">
              <span [id]="'p-' + p.category">{{ labels[p.category] }}</span>
              <span class="text-muted tabular-nums">{{ p.mastered }} z {{ p.total }}</span>
            </div>
            <div
              class="cells mt-2.5"
              role="progressbar"
              [attr.aria-labelledby]="'p-' + p.category"
              aria-valuemin="0"
              [attr.aria-valuemax]="p.total"
              [attr.aria-valuenow]="p.mastered"
            >
              @for (c of cells(p); track $index) {
                <i [class]="c"></i>
              }
            </div>
          </li>
        }
      </ul>
      <p class="text-muted mt-4 text-sm">
        Jedna kratka to jedno zadanie. Połowa oznacza rozpoczęte, pełna trzy poprawne odpowiedzi w
        odstępach.
      </p>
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
  protected minutes = (n: number) => Math.max(1, Math.round((n * 45) / 60));
  protected days = (n: number) => plural(n, 'dzień', 'dni', 'dni');
  protected cells = (p: { total: number; seen: number; mastered: number }) =>
    Array.from({ length: p.total }, (_, i) => (i < p.mastered ? 'done' : i < p.seen ? 'seen' : ''));
  protected setExam(e: Event): void {
    this.study.setExam((e.target as HTMLInputElement).value || null);
  }
}
