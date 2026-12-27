import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  addDays,
  addMonths,
  fullDate,
  monthName,
  monthWeeks,
  shortDate,
} from '../../core/logic/month';
import { dayKey } from '../../core/logic/study';
import { Dropdown } from './dropdown';
import { SheetDirective } from './sheet.directive';
import { SheetHeadComponent } from './sheet-head.component';
import { IconComponent } from './icon.component';

/** Pole daty z kalendarzem. Wartość to RRRR-MM-DD albo null. */
@Component({
  selector: 'app-date',
  imports: [IconComponent, SheetDirective, SheetHeadComponent],
  template: `
    <label [attr.for]="id" [id]="id + '-l'" [class]="labelClass()">{{ label() }}</label>
    <button
      #trigger
      type="button"
      aria-haspopup="dialog"
      class="field field-button tabular-nums"
      [id]="id"
      [attr.aria-labelledby]="id + '-l ' + id + '-v'"
      [attr.aria-expanded]="open()"
      (click)="toggle()"
      (keydown.escape)="close()"
    >
      <span [id]="id + '-v'" [class.text-muted]="!value()">{{
        value() ? short(value()!) : 'Wybierz datę'
      }}</span>
      <app-icon name="calendar" class="text-muted" />
    </button>
    @if (open()) {
      <dialog
        #pop
        appSheet="phone"
        popover="manual"
        class="pop pop-date"
        [attr.aria-label]="label() + ', kalendarz'"
        (keydown.escape)="escape($event)"
        (close)="closed()"
      >
        <app-sheet-head [title]="label()" [titleId]="id + '-t'" />
        <div class="mx-auto max-w-80 p-3">
          <div class="flex items-center justify-between">
            <button
              type="button"
              class="hover:bg-sunken grid size-11 place-items-center rounded-md disabled:opacity-30"
              aria-label="Poprzedni miesiąc"
              [disabled]="!canGoBack()"
              (click)="cursor.set(clamp(addMonths(cursor(), -1)))"
            >
              <app-icon name="chevron" class="rotate-90" />
            </button>
            <p class="font-semibold" aria-live="polite">{{ title() }}</p>
            <button
              type="button"
              class="hover:bg-sunken grid size-11 place-items-center rounded-md"
              aria-label="Następny miesiąc"
              (click)="cursor.set(addMonths(cursor(), 1))"
            >
              <app-icon name="chevron" class="-rotate-90" />
            </button>
          </div>
          <table class="mt-1 w-full table-fixed text-center tabular-nums" (keydown)="key($event)">
            <thead>
              <tr>
                @for (d of weekdays; track d[0]) {
                  <th scope="col" class="text-muted h-8 text-xs font-normal">
                    <span aria-hidden="true">{{ d[0] }}</span><span class="sr-only">{{
                      d[1]
                    }}</span>
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @for (week of weeks(); track $index) {
                <tr>
                  @for (d of week; track $index) {
                    <td class="p-0">
                      @if (d) {
                        <button
                          type="button"
                          class="pop-day"
                          [class.today]="d === today"
                          [class.on]="d === value()"
                          [disabled]="!!min() && d < min()!"
                          [attr.data-day]="d"
                          [attr.tabindex]="d === cursor() ? 0 : -1"
                          [attr.aria-label]="full(d)"
                          [attr.aria-pressed]="d === value()"
                          [attr.aria-current]="d === today ? 'date' : null"
                          (click)="choose(d)"
                        >
                          {{ +d.slice(8) }}
                        </button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
          <div class="border-line mt-2 flex justify-between border-t pt-2 text-sm">
            <button
              type="button"
              class="text-accent min-h-11 px-2 font-medium hover:underline"
              (click)="choose(today)"
            >
              Dziś
            </button>
            @if (value()) {
              <button
                type="button"
                class="text-muted hover:text-ink min-h-11 px-2 hover:underline"
                (click)="choose(null)"
              >
                Usuń datę
              </button>
            }
          </div>
        </div>
      </dialog>
    }
  `,
})
export class DateComponent extends Dropdown {
  protected override readonly whole = true;
  readonly label = input.required<string>();
  readonly labelClass = input('');
  readonly value = input<string | null>(null);
  /** Najwcześniejszy dzień, który można wybrać. */
  readonly min = input<string | null>(null);
  readonly changed = output<string | null>();

  private readonly render = inject(Injector);
  protected today = dayKey(new Date());
  /** Dzień, na którym stoi klawiatura. Wyznacza też widoczny miesiąc. */
  protected readonly cursor = signal(this.today);
  protected readonly weeks = computed(() => monthWeeks(this.cursor()));
  protected readonly title = computed(() => monthName(this.cursor()));
  protected readonly canGoBack = computed(
    () => !this.min() || this.cursor().slice(0, 7) > this.min()!.slice(0, 7),
  );
  protected readonly addMonths = addMonths;
  protected readonly short = shortDate;
  protected readonly full = fullDate;
  protected readonly weekdays = [
    ['pn', 'poniedziałek'],
    ['wt', 'wtorek'],
    ['śr', 'środa'],
    ['cz', 'czwartek'],
    ['pt', 'piątek'],
    ['sb', 'sobota'],
    ['nd', 'niedziela'],
  ];

  protected override show(): void {
    this.today = dayKey(new Date());
    this.cursor.set(this.clamp(this.value() ?? this.today));
    super.show();
  }

  protected override opened(): void {
    this.focusDay();
  }

  protected escape(e: Event): void {
    e.preventDefault();
    this.close(true);
  }

  protected choose(day: string | null): void {
    this.close(true);
    if (day !== this.value()) this.changed.emit(day);
  }

  protected clamp(day: string): string {
    const min = this.min();
    return min && day < min ? min : day;
  }

  protected key(e: KeyboardEvent): void {
    const c = this.cursor();
    const weekday = (new Date(`${c}T00:00:00Z`).getUTCDay() + 6) % 7;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(c, -1),
      ArrowRight: () => addDays(c, 1),
      ArrowUp: () => addDays(c, -7),
      ArrowDown: () => addDays(c, 7),
      PageUp: () => addMonths(c, -1),
      PageDown: () => addMonths(c, 1),
      Home: () => addDays(c, -weekday),
      End: () => addDays(c, 6 - weekday),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    this.cursor.set(this.clamp(move()));
    afterNextRender(() => this.focusDay(), { injector: this.render });
  }

  private focusDay(): void {
    this.pop()
      ?.nativeElement.querySelector<HTMLElement>(`[data-day="${this.cursor()}"]`)
      ?.focus({ preventScroll: true });
  }
}
