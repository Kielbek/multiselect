import {
  Component,
  DOCUMENT,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { isCorrect, isIdealized } from '../../core/logic/scoring';
import { CATEGORY_LABELS, isGradable } from '../../core/models/question.model';
import { HistoryService } from '../../core/services/history.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { TestEngineService } from '../../core/services/test-engine.service';
import { PAIR_STATUS, answerLabel, choices, clock } from '../../shared/ui/format';
import { FigureCellComponent, FigureComponent } from '../../shared/ui/figure.component';
import { ReviewItemsComponent } from './review-items.component';

@Component({
  selector: 'app-exam-runner',
  imports: [ReviewItemsComponent, FigureComponent, FigureCellComponent],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    <div class="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-5 sm:px-6">
      <header class="flex flex-wrap items-center gap-x-5 gap-y-2">
        <p class="mr-auto font-semibold">{{ engine.config()?.title }}</p>
        @if (engine.secondsLeft() !== null) {
          <p
            role="timer"
            class="text-lg font-semibold tabular-nums"
            [class.text-bad]="engine.secondsLeft()! < 60"
          >
            <span class="sr-only">Pozostały czas:</span> {{ clock(engine.secondsLeft()!) }}
          </p>
        }
        <button type="button" class="btn" (click)="finish()">Zakończ</button>
      </header>

      <div class="mt-4">
        <div class="text-muted flex justify-between text-sm tabular-nums">
          <span>Pytanie {{ engine.index() + 1 }} z {{ engine.total() }}</span>
          <span>{{ engine.isExam() ? 'Tryb egzaminu' : 'Tryb nauki' }}</span>
        </div>
        <div class="bg-line mt-2 h-1.5 overflow-hidden rounded-full" aria-hidden="true">
          <div
            class="bg-accent h-full transition-[width]"
            [style.width.%]="((engine.index() + 1) / engine.total()) * 100"
          ></div>
        </div>
      </div>

      @if (!engine.isExam()) {
        <div class="tabs mt-4" role="group" aria-label="Widok">
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="view() === 'question'"
            (click)="view.set('question')"
          >
            Pytanie
          </button>
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="view() === 'review'"
            (click)="view.set('review')"
          >
            Do powtórki ({{ history.flagged().length }})
          </button>
        </div>
      }

      @if (view() === 'review') {
        <app-review-items
          class="mt-5 block"
          [ids]="history.flagged()"
          title="Nie masz oznaczonych pytań"
          empty="Oznacz pytanie, do którego chcesz wrócić."
          (removed)="history.toggleFlag($event)"
        />
      } @else if (engine.current(); as q) {
        <section class="mt-4 flex-1 sm:mt-8" aria-labelledby="question">
          <div class="flex min-h-6 items-center gap-3">
            @if (engine.isExam()) {
              @if (engine.questionSecondsLeft() !== null) {
                <span class="tag text-warn tabular-nums"
                  >Limit na to zadanie: {{ clock(engine.questionSecondsLeft()!) }}</span
                >
              }
            } @else {
              <span class="text-muted text-sm">{{ labels[q.category] }}</span>
              <button
                type="button"
                class="text-accent ml-auto min-h-11 text-sm underline"
                [attr.aria-pressed]="flagged()"
                (click)="history.toggleFlag(q.id)"
              >
                {{ flagged() ? 'Usuń z powtórek' : 'Do powtórki' }}
              </button>
            }
          </div>
          <h1 #heading id="question" tabindex="-1" class="mt-3 text-2xl leading-snug outline-none">
            {{ q.text }}
          </h1>

          @if (q.figure; as figure) {
            <app-figure class="mt-6" [figure]="figure" />
          }
          <div
            class="mt-7 grid gap-2.5"
            [class.sm:grid-cols-2]="q.type === 'yn'"
            [class.figure-options]="q.type === 'figural'"
            role="group"
            aria-labelledby="question"
          >
            @for (c of options(); track c.value; let i = $index) {
              <button
                type="button"
                data-option
                class="border-control bg-raised flex min-h-13 items-center gap-3 rounded-md border px-4 py-3 text-left transition-colors not-disabled:hover:border-accent"
                [class]="optionTone(c.value)"
                [attr.aria-pressed]="engine.selected() === c.value"
                [disabled]="engine.answer() !== null"
                (click)="engine.select(c.value)"
              >
                <kbd
                  class="hidden size-6 opacity-70 border-current shrink-0 place-items-center rounded border font-sans text-xs sm:grid"
                  aria-hidden="true"
                  >{{ i + 1 }}</kbd
                >
                @if (q.optionFigures; as figures) {
                  <span class="sr-only">{{ c.label }}</span>
                  <app-figure-cell class="size-20 shrink-0 sm:size-24" [cell]="figures[c.value]" />
                } @else {
                  {{ c.label }}
                }
                @if (engine.answer() && q.correctIndex === c.value) {
                  <span class="ml-auto shrink-0 text-sm font-medium">✓ Poprawna</span>
                } @else if (engine.answer() && gradable() && engine.selected() === c.value) {
                  <span class="ml-auto shrink-0 text-sm font-medium">✕ Twoja</span>
                }
              </button>
            }
          </div>

          @if (engine.freeOrder()) {
            <nav class="mt-8" aria-label="Pytania">
              <ol class="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
                @for (done of engine.map(); track $index) {
                  <li>
                    <button
                      type="button"
                      class="border-control grid h-11 w-full place-items-center rounded-md border text-sm tabular-nums"
                      [class]="
                        (done ? 'bg-accent-soft font-bold ' : 'bg-raised ') +
                        ($index === engine.index() ? 'outline-ink outline-2 outline-offset-1' : '')
                      "
                      [attr.aria-current]="$index === engine.index() ? 'step' : null"
                      [attr.aria-label]="
                        'Pytanie ' + ($index + 1) + (done ? ', jest odpowiedź' : ', bez odpowiedzi')
                      "
                      (click)="engine.goTo($index)"
                    >
                      {{ $index + 1 }}
                    </button>
                  </li>
                }
              </ol>
            </nav>
          }

          @if (!engine.isExam()) {
            @if (!engine.answer() && q.hint) {
              @if (hintFor() === q.id) {
                <p class="bg-sunken mt-5 rounded-md p-4 text-sm">
                  <strong>Podpowiedź.</strong> {{ q.hint }}
                </p>
              } @else {
                <button
                  type="button"
                  class="text-accent mt-3 min-h-11 text-sm underline"
                  (click)="hintFor.set(q.id)"
                >
                  Pokaż podpowiedź
                </button>
              }
            }
            <div aria-live="polite">
              @if (engine.answer(); as a) {
                <div #feedback class="panel mt-6 scroll-mb-28 space-y-3 text-sm leading-relaxed">
                  @if (gradable()) {
                    <p class="font-semibold" [class]="correct() ? 'text-good' : 'text-bad'">
                      {{ correct() ? '✓ Dobrze' : '✕ Błędna odpowiedź' }}
                    </p>
                  }
                  <p>{{ q.explanation }}</p>
                  @if (idealized()) {
                    <p class="bg-warn-soft text-warn rounded-md p-3">
                      <strong>Ryzyko autoprezentacji.</strong> Kilka takich potwierdzeń w jednym
                      teście może podważyć wiarygodność pozostałych odpowiedzi.
                    </p>
                  }
                  @if (engine.currentPair(); as p) {
                    <div class="border-line border-t pt-3">
                      <p class="flex flex-wrap items-center gap-2 font-semibold">
                        Para kontrolna
                        <span class="tag" [class]="status[p.status].tone">{{
                          status[p.status].label
                        }}</span>
                      </p>
                      <p class="mt-2">
                        Wcześniej: „{{ bank.get(p.firstId)?.text }}” Twoja odpowiedź:
                        {{ label(bank.get(p.firstId), p.firstValue) }}.
                      </p>
                      <p class="text-muted mt-1">
                        {{
                          p.rule === 'same'
                            ? 'Oba zdania mówią o tym samym, więc odpowiedzi powinny być podobne.'
                            : 'Zdania się wykluczają, więc odpowiedzi powinny być przeciwne.'
                        }}
                      </p>
                    </div>
                  } @else if (q.pairId) {
                    <p class="text-muted border-line border-t pt-3">
                      To pytanie ma parę kontrolną. Porównanie zobaczysz, gdy odpowiesz na oba.
                    </p>
                  }
                  @if (!gradable()) {
                    <p class="text-muted">
                      Tu nie ma dobrej ani złej odpowiedzi. Liczy się szczerość i zgodność z resztą
                      testu.
                    </p>
                  }
                </div>
              }
            </div>
          }
        </section>

        <footer
          class="bg-page border-line sticky bottom-0 -mx-4 mt-8 flex items-center gap-3 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:mx-0 sm:px-0"
        >
          @if (!engine.isExam() || engine.freeOrder()) {
            <button
              type="button"
              class="btn max-sm:min-h-12"
              [disabled]="!engine.canGoBack()"
              (click)="engine.previous()"
            >
              Wstecz
            </button>
          } @else {
            <p class="text-muted text-sm">Po przejściu dalej nie wrócisz do tego pytania.</p>
          }
          <button
            type="button"
            class="btn btn-primary ml-auto min-w-32 max-sm:min-h-12 max-sm:flex-1"
            [disabled]="engine.isExam() && !engine.freeOrder() && engine.selected() === null"
            (click)="next()"
          >
            {{ nextLabel() }}
          </button>
        </footer>
      }
    </div>
  `,
})
export class ExamRunnerComponent {
  protected readonly engine = inject(TestEngineService);
  protected readonly history = inject(HistoryService);
  protected readonly bank = inject(QuestionBankService);
  private readonly router = inject(Router);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly feedback = viewChild<ElementRef<HTMLElement>>('feedback');
  private readonly window = inject(DOCUMENT).defaultView;

  protected readonly labels = CATEGORY_LABELS;
  protected readonly status = PAIR_STATUS;
  protected readonly label = answerLabel;
  protected readonly clock = clock;
  protected readonly view = signal<'question' | 'review'>('question');
  protected readonly hintFor = signal<string | null>(null);

  protected readonly options = computed(() => {
    const q = this.engine.current();
    return q ? choices(q) : [];
  });
  protected readonly flagged = computed(() =>
    this.history.flagged().includes(this.engine.current()?.id ?? ''),
  );
  protected readonly gradable = computed(() => {
    const q = this.engine.current();
    return !!q && isGradable(q);
  });
  protected readonly correct = computed(() => {
    const q = this.engine.current();
    return !!q && isCorrect(q, this.engine.selected());
  });
  protected readonly idealized = computed(() => {
    const q = this.engine.current();
    const value = this.engine.answer()?.value;
    return !!q && value != null && isIdealized(q, value);
  });
  protected readonly nextLabel = computed(() => {
    if (this.engine.isLast()) return this.engine.freeOrder() ? 'Zakończ test' : 'Zobacz raport';
    if (this.engine.freeOrder()) return this.engine.selected() === null ? 'Pomiń' : 'Dalej';
    return this.engine.isExam() || this.engine.answer() ? 'Dalej' : 'Pomiń';
  });

  constructor() {
    // Koniec sesji (ostatnie pytanie, przycisk albo zegar) zawsze prowadzi przez to miejsce.
    effect(() => {
      if (this.engine.active()) return;
      const done = untracked(this.engine.finished);
      void this.router.navigate(done ? ['/raport', done.id] : ['/pulpit'], { replaceUrl: true });
    });
    // Czytnik ekranu i klawiatura zaczynają od treści nowego pytania.
    effect(() => {
      this.engine.index();
      this.heading()?.nativeElement.focus({ preventScroll: true });
      this.window?.scrollTo({ top: 0 });
    });
    // Na telefonie wyjaśnienie wypada pod ekranem, więc je przewijamy w pole widzenia.
    effect(() => this.feedback()?.nativeElement.scrollIntoView({ block: 'nearest' }));
  }

  protected optionTone(value: number): string {
    const chosen = this.engine.selected() === value;
    if (this.engine.answer() && this.gradable()) {
      if (this.engine.current()?.correctIndex === value)
        return 'border-good! bg-good-soft! text-good';
      return chosen ? 'border-bad! bg-bad-soft! text-bad' : '';
    }
    return chosen ? 'border-accent! bg-accent! text-accent-ink font-medium' : '';
  }

  /** Na końcu testu wiedzy pytamy, bo można jeszcze wrócić do pominiętych pytań. */
  protected next(): void {
    if (this.engine.freeOrder() && this.engine.isLast()) this.finish();
    else this.engine.next();
  }

  protected finish(): void {
    const left = this.engine.total() - this.engine.answeredCount();
    if (left === 0 || confirm(`Zakończyć sesję? Pytania bez odpowiedzi: ${left}.`))
      this.engine.finish();
  }

  protected onKey(event: KeyboardEvent): void {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.repeat ||
      this.view() !== 'question'
    )
      return;
    const option = this.options()[Number(event.key) - 1];
    if (option) {
      this.engine.select(option.value);
      return;
    }
    if (event.key !== 'Enter') return;
    const target = event.target as HTMLElement;
    const isChosenOption = target.matches('[data-option][aria-pressed="true"]');
    if (target.closest('button, a') && !isChosenOption) return;
    if (this.engine.selected() === null) return;
    event.preventDefault();
    this.next();
  }
}
