import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { pickQuestions, standardTime } from '../../core/logic/sampling';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  Category,
  PSYCH_CATEGORIES,
  SessionMode,
} from '../../core/models/question.model';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { SelectComponent } from '../../shared/ui/select.component';
import { questionsLabel } from '../../shared/ui/format';

@Component({
  selector: 'app-session-setup',
  imports: [SelectComponent],
  template: `
    <div class="page max-w-4xl">
      <h1 class="text-2xl">Własny trening</h1>
      <form class="panel mt-6 space-y-7" (submit)="$event.preventDefault(); start()">
        <fieldset>
          <legend class="font-semibold">Tryb</legend>
          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            @for (m of modes; track m.value) {
              <label
                class="border-line has-checked:border-accent has-checked:bg-accent-soft flex gap-3 rounded-md border p-4"
              >
                <input
                  type="radio"
                  name="mode"
                  class="accent-accent mt-1"
                  [value]="m.value"
                  [checked]="mode() === m.value"
                  (change)="mode.set(m.value)"
                />
                <span
                  ><span class="font-medium">{{ m.label }}</span
                  ><span class="text-muted block text-sm">{{ m.text }}</span></span
                >
              </label>
            }
          </div>
        </fieldset>

        <fieldset>
          <legend class="font-semibold">Kategorie</legend>
          <div class="mt-3 grid gap-x-6 sm:grid-cols-2">
            @for (c of categories(); track c.id) {
              <label class="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  class="accent-accent size-4"
                  [checked]="selected().includes(c.id)"
                  (change)="toggle(c.id)"
                />
                {{ c.label }}
                <span class="text-muted ml-auto text-sm tabular-nums">{{ c.count }}</span>
              </label>
            }
          </div>
        </fieldset>

        <div class="grid gap-5 sm:grid-cols-2">
          <app-select
            class="flex flex-col gap-2"
            label="Liczba pytań"
            labelClass="font-semibold"
            [options]="countOptions()"
            [value]="effectiveCount()"
            (changed)="count.set($event)"
          />
          @if (mode() === 'exam') {
            <app-select
              class="flex flex-col gap-2"
              label="Tempo"
              labelClass="font-semibold"
              [options]="paces"
              [value]="factor()"
              (changed)="factor.set($event)"
            />
          }
        </div>

        @if (launcher.message(); as message) {
          <p role="alert" class="bg-warn-soft text-warn rounded-md p-3 text-sm">{{ message }}</p>
        }
        <div class="border-line flex flex-wrap items-center gap-4 border-t pt-5">
          <p class="text-muted mr-auto text-sm">
            {{ summary() }}
          </p>
          <button type="submit" class="btn btn-primary" [disabled]="!pool().length">
            {{ mode() === 'exam' ? 'Rozpocznij symulację' : 'Rozpocznij naukę' }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class SessionSetupComponent {
  private readonly bank = inject(QuestionBankService);
  protected readonly launcher = inject(SessionLauncherService);
  /** Parametr adresu ?tryb=exam. */
  readonly tryb = input<string>();

  protected readonly modes = [
    { value: 'learn', label: 'Nauka', text: 'Wyjaśnienie po odpowiedzi, podpowiedzi, bez zegara.' },
    {
      value: 'exam',
      label: 'Egzamin',
      text: 'Zegar, limit na zadania, bez cofania i podpowiedzi.',
    },
  ] as const;
  protected readonly mode = signal<SessionMode>('learn');
  protected readonly selected = signal<Category[]>([...PSYCH_CATEGORIES]);
  protected readonly count = signal(100);
  protected readonly factor = signal(1);

  protected readonly categories = computed(() => {
    const all = this.bank.filter({ mode: this.mode() });
    return CATEGORIES.map((id) => ({
      id,
      label: CATEGORY_LABELS[id],
      count: all.filter((q) => q.category === id).length,
    }));
  });
  protected readonly pool = computed(() =>
    this.selected().length
      ? this.bank.filter({ categories: this.selected(), mode: this.mode() })
      : [],
  );
  protected readonly counts = computed(() => {
    const max = this.pool().length;
    return [...[20, 40, 60, 100, 200, 400].filter((n) => n < max), ...(max ? [max] : [])];
  });
  protected readonly countOptions = computed(() =>
    this.counts().map((n) => ({
      value: n,
      label: n === this.pool().length ? `Wszystkie (${n})` : String(n),
    })),
  );
  protected readonly paces = [
    { value: 1, label: 'Standardowe' },
    { value: 0.75, label: 'Szybkie (o 25% mniej czasu)' },
  ];
  protected readonly effectiveCount = computed(() => {
    const c = this.counts();
    return c.find((n) => n >= this.count()) ?? c.at(-1) ?? 0;
  });
  /** Przykładowe losowanie ma te same proporcje kategorii co sesja, więc czas jest bliski rzeczywistemu. */
  private readonly sample = computed(() => pickQuestions(this.pool(), this.effectiveCount()));
  protected readonly minutes = computed(() => standardTime(this.sample(), this.factor()) / 60);

  protected readonly summary = computed(() => {
    if (!this.pool().length) return 'Wybierz co najmniej jedną kategorię.';
    const n = questionsLabel(this.effectiveCount());
    return this.mode() === 'exam' ? `${n}, około ${this.minutes()} min.` : `${n}.`;
  });

  constructor() {
    effect(() => {
      if (this.tryb() !== 'exam') return;
      this.mode.set('exam');
      // Orientacyjna długość badania podana przez KWP w Poznaniu.
      this.count.set(400);
    });
  }

  protected toggle(c: Category): void {
    this.selected.update((list) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]));
  }

  protected start(): void {
    const exam = this.mode() === 'exam';
    void this.launcher.launch({
      preset: 'custom',
      title: exam ? 'Symulacja egzaminu' : 'Nauka',
      mode: this.mode(),
      count: this.effectiveCount(),
      categories: this.selected(),
      timeFactor: exam ? this.factor() : null,
    });
  }
}
