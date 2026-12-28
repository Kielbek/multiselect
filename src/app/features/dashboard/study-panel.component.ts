import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReminderService } from '../../core/services/reminder.service';
import { CATEGORY_LABELS, Category } from '../../core/models/question.model';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { StudyService } from '../../core/services/study.service';
import { dayKey } from '../../core/logic/study';
import { DateComponent } from '../../shared/ui/date.component';
import { SelectComponent } from '../../shared/ui/select.component';
import { plural } from '../../shared/ui/format';

@Component({
  selector: 'app-study-panel',
  host: { class: 'block' },
  imports: [RouterLink, SelectComponent, DateComponent],
  template: `
    <section class="block-lead grid gap-8 md:grid-cols-2" aria-labelledby="study-title">
      <div>
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="study-title" class="text-lg">Dzisiejsza nauka</h2>
          <app-select
            class="w-52 text-sm"
            label="Czego się uczę"
            labelClass="sr-only"
            [options]="focuses"
            [value]="study.focus()"
            (changed)="study.setFocus($event)"
          />
        </div>
        @if (study.plan().ids.length; as n) {
          <p class="mt-3 text-5xl leading-none font-bold sm:text-6xl">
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
          <p class="mt-3 text-5xl leading-none font-bold">Na dziś koniec</p>
          <p class="text-muted mt-3">Wszystko zrobione. Wróć jutro.</p>
        }
      </div>
      <div>
        <p class="text-lg font-bold">
          @if (study.daysLeft(); as left) {
            {{ days(left) }} do testu
          } @else if (study.daysLeft() === 0) {
            Test jest dziś. Powodzenia!
          } @else {
            Kiedy masz test?
          }
        </p>
        @if (showCalendar()) {
          <ol class="mt-3 grid grid-cols-7 gap-1 text-sm tabular-nums">
            @for (d of study.calendar(); track d.day) {
              <li
                class="border-line grid h-11 place-items-center rounded-md border"
                [class]="
                  (d.done
                    ? 'bg-ink! text-page! font-bold '
                    : d.today || d.exam
                      ? 'bg-raised '
                      : 'text-muted bg-raised/60 ') +
                  (d.today ? 'outline-ink outline-2 outline-offset-1 ' : '') +
                  (d.exam ? 'border-bad! text-bad! border-2 font-bold' : '')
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
        } @else {
          <p class="text-muted mt-2">Podaj datę, a rozłożymy naukę na dni.</p>
        }
        <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <app-date
            class="flex items-center gap-3"
            label="Data testu"
            labelClass="whitespace-nowrap"
            [min]="today"
            [value]="study.exam()"
            (changed)="study.setExam($event)"
          />
          @if (!reminders.current()) {
            <a routerLink="/konto" class="text-accent inline-flex min-h-11 items-center underline"
              >Przypominaj mi mailem</a
            >
          }
          @if (study.streak() > 1) {
            <p>Nauka z rzędu: {{ days(study.streak()) }}</p>
          }
        </div>
      </div>
    </section>

    @if (started()) {
      <section class="panel mt-5" aria-labelledby="mastered">
        <h2 id="mastered" class="text-lg">Opanowane zadania</h2>
        <ul class="mt-4 grid gap-x-10 gap-y-6 md:grid-cols-2">
          @for (p of study.progress(); track p.category) {
            <li [class]="tones[p.category]">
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
          Jedna kratka to jedno zadanie. Najjaśniejsza czeka, średnia jest rozpoczęta, a
          najciemniejsza opanowana po trzech poprawnych odpowiedziach.
        </p>
      </section>
    }
  `,
})
export class StudyPanelComponent {
  /** Nowa osoba nie widzi jeszcze pustych statystyk. */
  readonly started = input(false);
  protected readonly study = inject(StudyService);
  protected readonly showCalendar = computed(() =>
    this.study.calendar().some((d) => d.done || d.exam),
  );
  protected readonly reminders = inject(ReminderService);
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly labels = CATEGORY_LABELS;
  protected readonly tones: Partial<Record<Category, string>> = {
    knowledge: 'tone-blue',
    logic: 'tone-yellow',
    figural: 'tone-green',
    verbal: 'tone-coral',
  };
  protected readonly focuses = [
    { value: 'all', label: 'Wszystkie testy' },
    { value: 'knowledge', label: 'Test wiedzy' },
    { value: 'psych', label: 'Test psychologiczny' },
  ] as const;
  protected readonly today = dayKey(new Date());

  constructor() {
    this.study.refreshDay();
    // Zmiana daty testu ma trafić do włączonych przypomnień.
    effect(() => {
      if (this.reminders.outdated()) void this.reminders.sync();
    });
  }

  protected tasks = (n: number) => plural(n, 'zadanie', 'zadania', 'zadań');
  protected minutes = (n: number) => Math.max(1, Math.round((n * 45) / 60));
  protected days = (n: number) => plural(n, 'dzień', 'dni', 'dni');
  protected cells = (p: { total: number; seen: number; mastered: number }) =>
    Array.from({ length: p.total }, (_, i) => (i < p.mastered ? 'done' : i < p.seen ? 'seen' : ''));
}
