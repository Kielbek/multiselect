import { Component, computed, inject } from '@angular/core';
import { MASTERED } from '../../core/logic/study';
import { PlanService } from '../../core/services/plan.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { StudyService } from '../../core/services/study.service';
import { ProBadgeComponent } from '../../shared/ui/pro-badge.component';
import STATS from '../../../content/stats.json';

/** Tematy testu wiedzy z postępem. Klik zaczyna krótką sesję z jednego tematu. */
@Component({
  selector: 'app-topics',
  host: { class: 'block w-full' },
  imports: [ProBadgeComponent],
  template: `
    <details class="group border-line border-t pt-1" [open]="wide">
      <summary class="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
        Ćwicz jeden temat
        @if (!plan.isPro()) {
          <app-pro-badge [locked]="true" />
        }
        <svg
          class="ml-auto size-5 fill-none stroke-current stroke-2 transition-transform group-open:rotate-180"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <ul class="mt-1 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        @for (t of topics(); track t.name) {
          <li class="border-line border-b">
            <button
              type="button"
              class="hover:text-accent flex min-h-14 w-full items-center gap-4 py-2 text-left"
              [attr.aria-label]="
                'Ćwicz temat: ' + t.name + '. Opanowane ' + t.done + ' z ' + t.total
              "
              (click)="launcher.topic(t.name)"
            >
              <span class="mr-auto">{{ t.name }}</span>
              <span class="w-16 shrink-0 text-right text-sm">
                <span class="text-muted tabular-nums">{{ t.done }} z {{ t.total }}</span>
                <span class="bg-sunken mt-1 block h-1.5 overflow-hidden rounded-full">
                  <span
                    class="bg-series block h-full rounded-full"
                    [style.width.%]="(t.done / t.total) * 100"
                  ></span>
                </span>
              </span>
            </button>
          </li>
        }
      </ul>
    </details>
  `,
})
export class TopicsComponent {
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly plan = inject(PlanService);
  private readonly bank = inject(QuestionBankService);
  private readonly study = inject(StudyService);
  /** Na telefonie lista jest zwinięta, żeby nie wydłużać pulpitu. */
  protected readonly wide = globalThis.matchMedia?.('(min-width: 40rem)').matches ?? true;

  protected readonly topics = computed(() => {
    const { cards } = this.study.snapshot();
    const done = this.bank
      .accessible()
      .filter((q) => q.type === 'knowledge' && (cards[q.id]?.level ?? 0) >= MASTERED);
    return Object.entries(STATS.topics).map(([name, total]) => ({
      name,
      total,
      done: done.filter((q) => q.traits[0] === name).length,
    }));
  });
}
