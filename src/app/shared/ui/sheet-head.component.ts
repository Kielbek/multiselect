import { Component, inject, input } from '@angular/core';
import { IconComponent } from './icon.component';
import { SheetDirective } from './sheet.directive';

/** Uchwyt, tytuł i przycisk zamykania w oknie wysuwanym od dołu. */
@Component({
  selector: 'app-sheet-head',
  host: { class: 'sheet-head' },
  imports: [IconComponent],
  template: `
    <span class="sheet-handle" aria-hidden="true"></span>
    <div class="flex items-center justify-between gap-3 pr-2 pl-4">
      <h2 [id]="titleId()" class="text-lg">{{ title() }}</h2>
      <button
        type="button"
        class="grid size-11 shrink-0 place-items-center"
        aria-label="Zamknij"
        (click)="sheet.close()"
      >
        <app-icon class="size-6" name="close" />
      </button>
    </div>
  `,
})
export class SheetHeadComponent {
  readonly title = input.required<string>();
  readonly titleId = input.required<string>();
  protected readonly sheet = inject(SheetDirective);
}
