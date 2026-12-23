import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CATEGORIES, CATEGORY_LABELS } from '../../core/models/question.model';
import { PlanService } from '../../core/services/plan.service';
import { ImportSummary, QuestionBankService } from '../../core/services/question-bank.service';
import { questionsLabel } from '../../shared/ui/format';

const MAX_BYTES = 3_000_000;

@Component({
  selector: 'app-question-bank',
  imports: [DatePipe],
  template: `
    <div class="page max-w-3xl space-y-10">
      <header>
        <h1 class="text-2xl">Baza pytań</h1>
        <p class="text-muted mt-2">
          {{ questions(bank.all().length) }} w bazie, w Twoim planie dostępne:
          {{ bank.accessible().length }}. Wszystkie pytania podstawowe są autorskie i nie pochodzą z
          testu MultiSelect-R.
        </p>
      </header>

      <section class="panel" aria-labelledby="stats-title">
        <h2 id="stats-title" class="text-lg">Zawartość</h2>
        <table class="mt-3 w-full text-sm">
          <thead class="text-muted text-left">
            <tr>
              <th scope="col" class="py-2 font-medium">Kategoria</th>
              <th scope="col" class="text-right font-medium">FREE</th>
              <th scope="col" class="text-right font-medium">PRO</th>
              <th scope="col" class="text-right font-medium">Pary</th>
            </tr>
          </thead>
          <tbody>
            @for (r of rows(); track r.label) {
              <tr class="border-line border-t">
                <th scope="row" class="py-2 text-left font-normal">{{ r.label }}</th>
                <td class="text-right tabular-nums">{{ r.free }}</td>
                <td class="text-right tabular-nums">{{ r.pro }}</td>
                <td class="text-right tabular-nums">{{ r.pairs }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section class="panel" aria-labelledby="import-title">
        <h2 id="import-title" class="text-lg">Import paczki JSON</h2>
        <p class="text-muted mt-1 text-sm">
          Każdy rekord jest sprawdzany. Błędne i powtórzone pytania zostaną pominięte. Pytania z
          polem „tier”: „pro” działają tylko w planie PRO.
        </p>
        <label
          class="btn focus-within:outline-accent mt-4 focus-within:outline-2 focus-within:outline-offset-2"
        >
          Wybierz plik
          <input
            type="file"
            accept=".json,application/json"
            class="sr-only"
            (change)="onFile($event)"
          />
        </label>
        <div aria-live="polite">
          @if (result(); as r) {
            <div
              class="mt-4 rounded-md p-4 text-sm"
              [class]="r.added ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad'"
            >
              <p class="font-semibold">
                {{
                  r.added
                    ? 'Dodano ' + questions(r.added) + ' z paczki „' + r.name + '”.'
                    : 'Nie dodano żadnych pytań.'
                }}
              </p>
              @if (r.errors.length + r.warnings.length) {
                <ul class="text-ink mt-2 max-h-60 list-disc space-y-1 overflow-y-auto pl-5">
                  @for (e of r.errors; track $index) {
                    <li>{{ e }}</li>
                  }
                  @for (w of r.warnings; track $index) {
                    <li>{{ w }}</li>
                  }
                </ul>
              }
            </div>
          }
        </div>
        @if (bank.packs().length) {
          <h3 class="mt-6">Zaimportowane paczki</h3>
          <ul class="divide-line divide-y">
            @for (p of bank.packs(); track p.id) {
              <li class="flex items-center gap-4 py-2 text-sm">
                <span class="mr-auto"
                  >{{ p.name
                  }}<span class="text-muted block"
                    >{{ questions(p.questions.length) }},
                    {{ p.importedAt | date: 'dd.MM.yyyy' }}</span
                  ></span
                >
                <button
                  type="button"
                  class="text-accent min-h-11 underline"
                  [attr.aria-label]="'Usuń paczkę ' + p.name"
                  (click)="remove(p.id, p.name)"
                >
                  Usuń
                </button>
              </li>
            }
          </ul>
        }
      </section>

      <section class="panel" aria-labelledby="prompt-title">
        <h2 id="prompt-title" class="text-lg">Szablon promptu do nowych paczek</h2>
        <p class="text-muted mt-1 text-sm">
          Uzupełnij pola w klamrach i generuj po 40–50 pytań naraz. Przed importem przeczytaj wynik,
          bo walidator sprawdza format, a nie poprawność merytoryczną.
        </p>
        <details class="mt-3" (toggle)="loadPrompt()">
          <summary class="text-accent py-2 text-sm">Pokaż szablon</summary>
          <pre
            class="bg-sunken mt-2 max-h-96 overflow-auto rounded-md p-4 text-xs whitespace-pre-wrap"
            >{{ prompt() ?? 'Wczytuję…' }}</pre>
        </details>
        <button type="button" class="btn mt-3" (click)="copy()">{{ copyLabel() }}</button>
      </section>
    </div>
  `,
})
export class QuestionBankComponent {
  protected readonly bank = inject(QuestionBankService);
  protected readonly plan = inject(PlanService);
  private readonly http = inject(HttpClient);

  protected readonly questions = questionsLabel;
  protected readonly result = signal<ImportSummary | null>(null);
  protected readonly prompt = signal<string | null>(null);
  protected readonly copyLabel = signal('Kopiuj szablon');

  protected readonly rows = computed(() =>
    CATEGORIES.map((c) => {
      const list = this.bank.filter({ categories: [c] });
      const free = list.filter((q) => q.tier === 'free').length;
      return {
        label: CATEGORY_LABELS[c],
        free,
        pro: list.length - free,
        pairs: new Set(list.flatMap((q) => q.pairId ?? [])).size,
      };
    }),
  );

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      this.result.set({
        name: file.name,
        added: 0,
        errors: ['Plik jest większy niż 3 MB. Podziel go na mniejsze paczki.'],
        warnings: [],
      });
    } else {
      this.result.set(this.bank.importPack(await file.text(), file.name));
    }
    // Pozwala wybrać ten sam plik ponownie po poprawkach.
    input.value = '';
  }

  protected remove(id: string, name: string): void {
    if (confirm(`Usunąć paczkę „${name}”? Pytania znikną też z dawnych raportów.`))
      this.bank.removePack(id);
  }

  protected async loadPrompt(): Promise<string> {
    const cached = this.prompt();
    if (cached) return cached;
    const text = await firstValueFrom(
      this.http.get('assets/prompt-pytania.md', { responseType: 'text' }),
    );
    this.prompt.set(text);
    return text;
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(await this.loadPrompt());
      this.copyLabel.set('Skopiowano');
    } catch {
      this.copyLabel.set('Nie udało się skopiować. Rozwiń szablon i zaznacz tekst');
    }
    setTimeout(() => this.copyLabel.set('Kopiuj szablon'), 3000);
  }
}
