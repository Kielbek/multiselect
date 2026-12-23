import { Component, input, signal } from '@angular/core';
import { Question } from '../../core/models/question.model';
import { FigureCellComponent, FigureComponent } from '../../shared/ui/figure.component';

/** Jedno zadanie graficzne do zrobienia bez uruchamiania sesji. */
@Component({
  selector: 'app-try-question',
  imports: [FigureComponent, FigureCellComponent],
  host: { class: 'block' },
  template: `
    <p class="font-medium">{{ q().text }}</p>
    @if (q().figure; as figure) {
      <app-figure class="mt-4" [figure]="figure" />
    }
    <div class="mt-4 grid max-w-md grid-cols-6 gap-1.5" role="group" aria-label="Odpowiedzi">
      @for (cell of q().optionFigures; track $index) {
        <button
          type="button"
          class="border-control bg-surface hover:border-accent hover:bg-accent-soft aspect-square rounded-md border transition-colors"
          [class]="tone($index)"
          [attr.aria-label]="'Figura ' + 'ABCDEF'[$index]"
          [attr.aria-pressed]="picked() === $index"
          (click)="picked.set($index)"
        >
          <app-figure-cell [cell]="cell" />
        </button>
      }
    </div>
    <div aria-live="polite">
      @if (picked() !== null) {
        <p class="mt-4 text-sm">
          <strong [class]="picked() === q().correctIndex ? 'text-good' : 'text-bad'">
            {{ picked() === q().correctIndex ? '✓ Dobrze.' : '✕ Poprawna to ' + correct() + '.' }}
          </strong>
          {{ q().explanation }}
        </p>
      }
    </div>
  `,
})
export class TryQuestionComponent {
  readonly q = input.required<Question>();
  protected readonly picked = signal<number | null>(null);

  protected correct(): string {
    return 'ABCDEF'[this.q().correctIndex ?? 0];
  }
  protected tone(i: number): string {
    if (this.picked() === null) return '';
    if (i === this.q().correctIndex) return 'bg-good-soft! text-good border-good!';
    return i === this.picked() ? 'bg-bad-soft! text-bad border-bad!' : 'opacity-60';
  }
}
