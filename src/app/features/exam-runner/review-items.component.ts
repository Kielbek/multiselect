import { Component, computed, inject, input, output } from '@angular/core';
import { CATEGORY_LABELS } from '../../core/models/question.model';
import { QuestionBankService } from '../../core/services/question-bank.service';

@Component({
  selector: 'app-review-items',
  template: `
    <ul class="divide-line divide-y">
      @for (q of items(); track q.id) {
        <li class="flex items-start gap-4 py-3">
          <div class="mr-auto">
            <p>{{ q.text }}</p>
            <p class="text-muted text-sm">{{ labels[q.category] }}</p>
          </div>
          <button
            type="button"
            class="text-accent -my-1.5 min-h-11 text-sm underline"
            [attr.aria-label]="'Usuń z listy: ' + q.text"
            (click)="removed.emit(q.id)"
          >
            Usuń
          </button>
        </li>
      } @empty {
        <li class="text-muted py-3">{{ empty() }}</li>
      }
    </ul>
  `,
})
export class ReviewItemsComponent {
  private readonly bank = inject(QuestionBankService);
  readonly ids = input.required<string[]>();
  readonly empty = input.required<string>();
  readonly removed = output<string>();
  protected readonly labels = CATEGORY_LABELS;
  protected readonly items = computed(() => this.ids().flatMap((id) => this.bank.get(id) ?? []));
}
