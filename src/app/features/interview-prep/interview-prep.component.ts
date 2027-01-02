import { Component, computed, inject, signal } from '@angular/core';
import { CATEGORY_LABELS } from '../../core/models/question.model';
import { HistoryService } from '../../core/services/history.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { StorageService } from '../../core/services/storage.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { answerLabel } from '../../shared/ui/format';
import { MockInterviewComponent } from './mock-interview.component';

const GROUPS = [
  {
    title: 'Motywacja',
    items: [
      {
        id: 'mot-1',
        text: 'Umiem powiedzieć w dwóch zdaniach, dlaczego wybieram Policję.',
        tip: 'Powód ma być Twój. Hasła o pomaganiu ludziom poprzyj przykładem.',
      },
      {
        id: 'mot-2',
        text: 'Wiem, jak wyglądają pierwsze lata służby.',
        tip: 'Szkolenie podstawowe, praca zmianowa, zadania w wybranej jednostce.',
      },
      {
        id: 'mot-3',
        text: 'Mam przemyślane, co w tej pracy będzie dla mnie trudne.',
        tip: 'Nazwanie trudności i sposobu radzenia sobie z nią brzmi wiarygodniej niż „nic”.',
      },
    ],
  },
  {
    title: 'Fakty z życiorysu',
    items: [
      {
        id: 'bio-1',
        text: 'Daty i miejsca pracy zgadzają się z dokumentami, które składam.',
        tip: 'Przejrzyj kwestionariusz osobowy przed rozmową.',
      },
      {
        id: 'bio-2',
        text: 'Umiem spokojnie wyjaśnić przerwy, zwolnienia i zmiany szkół.',
        tip: 'Wystarczy krótki, prawdziwy opis i wniosek na przyszłość.',
      },
      {
        id: 'bio-3',
        text: 'Nie zatajam mandatów, konfliktów z prawem ani używek, jeśli padnie pytanie.',
        tip: 'Dane kandydata są sprawdzane w osobnych etapach naboru.',
      },
    ],
  },
  {
    title: 'Przykłady zachowań',
    items: [
      {
        id: 'zach-1',
        text: 'Mam przykład sytuacji, w której trzeba było działać pod presją.',
        tip: 'Opisz sytuację, swoje działanie i wynik.',
      },
      {
        id: 'zach-2',
        text: 'Mam przykład konfliktu i tego, jak się skończył.',
        tip: 'Wspomnij, co dziś można zrobić lepiej.',
      },
      {
        id: 'zach-3',
        text: 'Mam przykład własnego błędu i jego naprawienia.',
        tip: 'Kandydat bez żadnych błędów jest mało wiarygodny.',
      },
      {
        id: 'zach-4',
        text: 'Mam przykład pracy w zespole i wykonania polecenia, które mi nie odpowiadało.',
        tip: 'Pokaż, jak zgłaszasz wątpliwości.',
      },
    ],
  },
  {
    title: 'Dzień badania',
    items: [
      {
        id: 'dzien-1',
        text: 'Znam miejsce i godzinę oraz mam dokument tożsamości.',
        tip: 'Szczegóły podaje jednostka, która prowadzi nabór.',
      },
      {
        id: 'dzien-2',
        text: 'Planuję normalny sen i nie przyjdę w chorobie ani po alkoholu.',
        tip: 'Zmęczenie wpływa na tempo i uwagę.',
      },
      {
        id: 'dzien-3',
        text: 'Gdy nie rozumiem pytania, poproszę o wyjaśnienie.',
        tip: 'To lepsze niż odpowiadanie na chybił trafił.',
      },
    ],
  },
];

const isIdList = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');

@Component({
  selector: 'app-interview-prep',
  imports: [EmptyStateComponent, MockInterviewComponent],
  template: `
    <div class="page max-w-4xl space-y-5">
      <header>
        <h1 class="text-2xl">Przygotowanie do rozmowy</h1>
        <div class="tabs mt-3" role="group" aria-label="Rodzaj rozmowy">
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="view() === 'board'"
            (click)="view.set('board')"
          >
            Kwalifikacyjna
          </button>
          <button
            type="button"
            class="tab"
            [attr.aria-pressed]="view() === 'psychologist'"
            (click)="view.set('psychologist')"
          >
            Z psychologiem
          </button>
        </div>
      </header>

      <!-- Ukrywamy zamiast usuwać, żeby zmiana zakładki nie przerwała próby. -->
      <app-mock-interview [class.hidden]="view() !== 'board'" />

      <div class="space-y-5" [class.hidden]="view() !== 'psychologist'">
        <header>
          <p class="text-muted">
            Ta lista pomaga przypomnieć sobie fakty i przykłady. Nie zawiera gotowych odpowiedzi, bo
            wyuczone kwestie trudno utrzymać w rozmowie.
          </p>
          <p class="mt-3 text-sm font-medium tabular-nums" aria-live="polite">
            Gotowe: {{ done().length }} z {{ total }}
          </p>
        </header>

        <section class="panel" aria-labelledby="topics-title">
          <h2 id="topics-title" class="text-lg">Tematy z Twoich testów</h2>
          <p class="text-muted mt-1 text-sm">
            Pary, w których odpowiedzi się rozjechały. Zastanów się, która jest prawdziwa i jaki
            przykład ją pokazuje.
          </p>
          <ul class="divide-line mt-2 divide-y">
            @for (t of topics(); track t.id) {
              <li class="py-3">
                <p class="text-muted text-sm">{{ t.category }}</p>
                @for (l of t.lines; track l.text) {
                  <p class="mt-1">
                    „{{ l.text }}” <span class="text-muted">{{ l.answer }}</span>
                  </p>
                }
              </li>
            } @empty {
              <li>
                <app-empty art="chairs">
                  <p class="font-semibold">Nie ma sprzecznych par</p>
                  <p class="text-muted mt-1">
                    {{
                      tested()
                        ? 'W ostatnich podejściach odpowiedzi do siebie pasują.'
                        : 'Zrób próbny test MultiSelect, a tematy do przemyślenia pojawią się tutaj.'
                    }}
                  </p>
                </app-empty>
              </li>
            }
          </ul>
        </section>

        @for (g of groups; track g.title) {
          <fieldset class="panel min-w-0">
            <legend class="float-left w-full text-lg tracking-tight font-semibold">
              {{ g.title }}
            </legend>
            <div class="divide-line clear-both divide-y">
              @for (item of g.items; track item.id) {
                <label class="flex items-start gap-3 py-3">
                  <input
                    type="checkbox"
                    class="accent-accent mt-1 size-4 shrink-0"
                    [checked]="done().includes(item.id)"
                    (change)="toggle(item.id)"
                  />
                  <span
                    >{{ item.text
                    }}<span class="text-muted block text-sm">{{ item.tip }}</span></span
                  >
                </label>
              }
            </div>
          </fieldset>
        }

        <section class="panel">
          <label for="notes" class="text-lg font-semibold">Notatki</label>
          <textarea
            id="notes"
            rows="6"
            class="field mt-3"
            aria-describedby="notes-info"
            [value]="notes()"
            (input)="saveNotes($any($event.target).value)"
          ></textarea>
          <p id="notes-info" class="text-muted mt-2 text-sm">
            Zapisują się tylko w tej przeglądarce.
          </p>
        </section>
      </div>
    </div>
  `,
})
export class InterviewPrepComponent {
  private readonly storage = inject(StorageService);
  private readonly history = inject(HistoryService);
  private readonly bank = inject(QuestionBankService);

  protected readonly view = signal<'board' | 'psychologist'>('board');
  protected readonly groups = GROUPS;
  protected readonly total = GROUPS.reduce((s, g) => s + g.items.length, 0);
  protected readonly done = signal<string[]>(this.storage.read('interview', [], isIdList));
  protected readonly notes = signal(this.storage.read('notes', '', (v) => typeof v === 'string'));

  /** Najnowszy wynik każdej pary; pokazujemy te, które nadal są sprzeczne. */
  protected readonly topics = computed(() => {
    const latest = new Map(
      [...this.history.attempts()]
        .reverse()
        .flatMap((a) => a.report.pairs.map((p) => [p.pairId, p] as const)),
    );
    return [...latest.values()]
      .filter((p) => p.status === 'contradiction')
      .flatMap((p) => {
        const a = this.bank.get(p.firstId);
        const b = this.bank.get(p.secondId);
        if (!a || !b) return [];
        const lines = [
          { text: a.text, answer: answerLabel(a, p.firstValue) },
          { text: b.text, answer: answerLabel(b, p.secondValue) },
        ];
        return [{ id: p.pairId, category: CATEGORY_LABELS[p.category], lines }];
      });
  });

  protected readonly tested = computed(() =>
    this.history.attempts().some((a) => a.report.pairs.length > 0),
  );

  protected toggle(id: string): void {
    this.done.update((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
    this.storage.write('interview', this.done());
  }

  protected saveNotes(text: string): void {
    this.notes.set(text);
    this.storage.write('notes', text);
  }
}
