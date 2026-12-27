import { Component, computed, input, output, signal } from '@angular/core';
import { Dropdown } from './dropdown';
import { SheetDirective } from './sheet.directive';
import { SheetHeadComponent } from './sheet-head.component';
import { IconComponent } from './icon.component';

export interface SelectOption<T extends string | number = string | number> {
  value: T;
  label: string;
  /** Dopisek po prawej, na przykład liczba punktów. */
  hint?: string;
}

/** Lista wyboru w wyglądzie strony. Klawisze działają jak w zwykłej liście przeglądarki. */
@Component({
  selector: 'app-select',
  imports: [IconComponent, SheetDirective, SheetHeadComponent],
  template: `
    <label [attr.for]="id" [id]="id + '-l'" [class]="labelClass()">{{ label() }}</label>
    <button
      #trigger
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      class="field field-button"
      [id]="id"
      [attr.aria-labelledby]="id + '-l'"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? id + '-list' : null"
      [attr.aria-activedescendant]="open() ? id + '-' + active() : null"
      (click)="toggle()"
      (keydown)="key($event)"
    >
      <span class="min-w-0 truncate" [class.text-muted]="!current()">{{
        current()?.label ?? placeholder()
      }}</span>
      <app-icon
        name="chevron"
        class="text-muted size-4 transition-transform motion-reduce:transition-none"
        [class.rotate-180]="open()"
      />
    </button>
    @if (open()) {
      <dialog
        #pop
        appSheet="phone"
        popover="manual"
        class="pop"
        [attr.aria-labelledby]="id + '-l'"
        (close)="closed()"
      >
        <app-sheet-head [title]="label()" [titleId]="id + '-t'" />
        <div
          role="listbox"
          tabindex="-1"
          class="p-1 outline-none"
          [id]="id + '-list'"
          [attr.aria-labelledby]="id + '-l'"
          [attr.aria-activedescendant]="id + '-' + active()"
          (keydown)="key($event)"
        >
          @for (o of options(); track o.value) {
            <div
              role="option"
              class="pop-option"
              [id]="id + '-' + $index"
              [class.on]="$index === active()"
              [attr.aria-selected]="o.value === value()"
              (pointermove)="active.set($index)"
              (click)="choose($index)"
            >
              <app-icon name="check" class="size-4" [class.invisible]="o.value !== value()" />
              <span class="flex-1">{{ o.label }}</span>
              @if (o.hint) {
                <span class="text-muted text-sm whitespace-nowrap tabular-nums">{{ o.hint }}</span>
              }
            </div>
          }
        </div>
      </dialog>
    }
  `,
})
export class SelectComponent<T extends string | number> extends Dropdown {
  readonly label = input.required<string>();
  readonly labelClass = input('');
  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly value = input<T | null>(null);
  readonly placeholder = input('Wybierz z listy');
  readonly changed = output<T>();

  protected readonly active = signal(0);
  private readonly index = computed(() =>
    this.options().findIndex((o) => o.value === this.value()),
  );
  protected readonly current = computed(() => this.options()[this.index()]);
  private typed = '';
  private typedAt = 0;

  protected override show(): void {
    this.active.set(Math.max(0, this.index()));
    super.show();
  }

  protected override opened(pop: HTMLDialogElement): void {
    // Okno na telefonie blokuje resztę strony, więc klawisze przejmuje sama lista.
    // Na komputerze przeglądarka zabiera fokus do okienka, a ma zostać na polu.
    const target = pop.open
      ? pop.querySelector<HTMLElement>('[role=listbox]')
      : this.trigger().nativeElement;
    target?.focus({ preventScroll: true });
    this.reveal(pop, true);
  }

  protected choose(i: number): void {
    const option = this.options()[i];
    this.close(true);
    if (option && option.value !== this.value()) this.changed.emit(option.value);
  }

  protected key(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey) return;
    const last = this.options().length - 1;
    const moves: Record<string, number> = {
      ArrowDown: this.active() + 1,
      ArrowUp: this.active() - 1,
      PageDown: this.active() + 8,
      PageUp: this.active() - 8,
      Home: 0,
      End: last,
    };
    const typing = e.key.length === 1 && (e.key !== ' ' || this.isTyping(e.timeStamp));
    if (e.key === 'Tab') {
      if (this.pop()?.nativeElement.open) return;
      this.close();
      return;
    }
    if (typing) this.search(e.key, e.timeStamp);
    else if (!this.open()) {
      // Enter i spacja otwierają listę same, jako kliknięcie przycisku.
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      this.show();
    } else if (e.key === 'Escape') this.close();
    else if (e.key === 'Enter' || e.key === ' ') this.choose(this.active());
    else if (e.key in moves) this.move(Math.max(0, Math.min(last, moves[e.key])));
    else return;
    e.preventDefault();
  }

  private isTyping(now: number): boolean {
    return this.typed !== '' && now - this.typedAt < 700;
  }

  /** Pisanie liter przeskakuje do pasującej pozycji. */
  private search(char: string, now: number): void {
    this.typed = (this.isTyping(now) ? this.typed : '') + char.toLocaleLowerCase('pl');
    this.typedAt = now;
    this.show();
    const i = this.options().findIndex((o) =>
      o.label.toLocaleLowerCase('pl').startsWith(this.typed),
    );
    if (i >= 0) this.move(i);
  }

  private move(i: number): void {
    this.active.set(i);
    const pop = this.pop()?.nativeElement;
    if (pop) this.reveal(pop);
  }

  /** Przewija samą listę, bo przewinięcie strony by ją zamknęło. */
  private reveal(pop: HTMLElement, center = false): void {
    const el = pop.querySelectorAll<HTMLElement>('[role=option]')[this.active()];
    if (!el) return;
    if (center) pop.scrollTop = el.offsetTop - (pop.clientHeight - el.offsetHeight) / 2;
    else if (el.offsetTop < pop.scrollTop) pop.scrollTop = el.offsetTop - 4;
    else if (el.offsetTop + el.offsetHeight > pop.scrollTop + pop.clientHeight)
      pop.scrollTop = el.offsetTop + el.offsetHeight - pop.clientHeight + 4;
  }
}
