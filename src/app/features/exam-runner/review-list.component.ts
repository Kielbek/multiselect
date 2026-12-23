import { Component, inject, signal } from '@angular/core';
import { HistoryService } from '../../core/services/history.service';
import { PlanService } from '../../core/services/plan.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { ProBadgeComponent } from '../../shared/ui/pro-badge.component';
import { ReviewItemsComponent } from './review-items.component';

@Component({
  selector: 'app-review-list',
  imports: [ReviewItemsComponent, ProBadgeComponent],
  template: `
    <div class="page max-w-3xl">
      <div class="flex flex-wrap items-center gap-4">
        <h1 class="mr-auto text-2xl">Do powtórki</h1>
        @if (history.reviewIds().length) {
          <button type="button" class="btn btn-primary max-sm:w-full" (click)="launcher.review()">
            Rozpocznij powtórkę
            @if (!plan.isPro()) {
              <app-pro-badge [locked]="true" />
            }
          </button>
        }
      </div>
      @if (launcher.message(); as message) {
        <p role="alert" class="bg-warn-soft text-warn mt-4 rounded-md p-3 text-sm">{{ message }}</p>
      }
      <section class="panel mt-6">
        <div class="border-line flex border-b" role="group" aria-label="Lista">
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="tab() === 'flagged'"
            (click)="tab.set('flagged')"
          >
            Oznaczone ({{ history.flagged().length }})
          </button>
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="tab() === 'mistakes'"
            (click)="tab.set('mistakes')"
          >
            Błędy i sprzeczności ({{ history.mistakes().length }})
          </button>
        </div>
        @if (tab() === 'flagged') {
          <app-review-items
            [ids]="history.flagged()"
            title="Nie masz oznaczonych pytań"
            empty="W trybie nauki użyj przycisku „Do powtórki” przy pytaniu, a trafi tutaj."
            (removed)="history.toggleFlag($event)"
          />
        } @else {
          <app-review-items
            [ids]="history.mistakes()"
            art="sheet"
            title="Nie ma błędów do poprawy"
            empty="Błędne odpowiedzi i sprzeczne pary pojawią się tu po zakończeniu sesji."
            (removed)="history.dismissMistake($event)"
          />
        }
      </section>
    </div>
  `,
})
export class ReviewListComponent {
  protected readonly history = inject(HistoryService);
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly plan = inject(PlanService);
  /** Zaczynamy od listy, na której coś jest. */
  protected readonly tab = signal<'flagged' | 'mistakes'>(
    !this.history.flagged().length && this.history.mistakes().length ? 'mistakes' : 'flagged',
  );
}
