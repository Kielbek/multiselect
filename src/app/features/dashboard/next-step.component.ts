import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecruitmentService } from '../../core/services/recruitment.service';
import { daysTo } from '../../shared/ui/format';

/** Najbliższy etap naboru na pulpicie. */
@Component({
  selector: 'app-next-step',
  imports: [DatePipe, RouterLink],
  host: { class: 'block' },
  template: `
    <section
      class="tone-panel tone-yellow flex flex-wrap items-center gap-x-6 gap-y-3"
      aria-labelledby="next-step"
    >
      <div class="mr-auto">
        <h2 id="next-step" class="text-lg">Moja rekrutacja</h2>
        <p class="mt-1">
          @if (service.upcoming()[0]; as e) {
            {{ daysTo(e.days) }}: {{ e.step.name }}, {{ e.date | date: 'dd.MM.yyyy' }}
          } @else {
            Zapisz daty etapów i dokumenty, które już masz.
          }
        </p>
      </div>
      <a routerLink="/rekrutacja" class="btn">
        {{ service.started() ? 'Otwórz' : 'Dodaj daty' }}
      </a>
    </section>
  `,
})
export class NextStepComponent {
  protected readonly service = inject(RecruitmentService);
  protected readonly daysTo = daysTo;

  constructor() {
    this.service.refreshDay();
  }
}
