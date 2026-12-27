import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { shuffle } from '../../core/logic/sampling';
import { incidents, unknownAnswer } from './incidents';

const key = 'mst.incident.v1';
interface Progress {
  index: number;
  answers: string[] | null;
}
function restore(): Progress {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Progress | null;
    if (saved && Number.isInteger(saved.index)) {
      const item = incidents[saved.index];
      if (
        item &&
        (saved.answers === null ||
          (Array.isArray(saved.answers) &&
            saved.answers.every((a, i) => item.questions[i]?.choices.includes(a))))
      )
        return saved;
    }
  } catch {
    /* Pamięć przeglądarki może być niedostępna. */
  }
  return { index: 0, answers: null };
}
@Component({
  selector: 'app-incident',
  imports: [RouterLink],
  template: ` <div class="page max-w-3xl!">
    <a routerLink="/pulpit" class="text-accent font-medium">← Pulpit</a>
    <h1 class="mt-4 text-3xl">Pamięć zdarzeń</h1>
    <section class="panel mt-6">
      <p class="text-muted text-sm">Zdarzenie {{ state().index + 1 }} z {{ total }}</p>
      @if (state().answers === null) {
        <h2 class="mt-3 text-xl">Zapamiętaj szczegóły</h2>
        <p class="my-6 border-l-4 border-accent pl-4 text-lg leading-relaxed">
          {{ incident().text }}
        </p>
        <p class="text-muted text-sm">
          Po rozpoczęciu opis zniknie. Nie wrócisz do niego ani do zatwierdzonych pytań. Jeśli w
          opisie brakuje informacji, wybierz „{{ unknown }}”.
        </p>
        <button class="btn btn-primary mt-6" (click)="begin()">Przejdź do pytań</button>
      } @else if (question(); as q) {
        <h2 aria-live="polite" class="my-5 text-xl">
          <span class="text-muted mb-2 block text-sm"
            >Pytanie {{ answers().length + 1 }} z {{ incident().questions.length }}</span
          >{{ q.prompt }}
        </h2>
        <div class="grid gap-3">
          @for (option of options(); track option) {
            <button
              class="border-line hover:border-accent rounded-lg border p-4 text-left aria-pressed:border-accent aria-pressed:bg-accent-soft"
              [attr.aria-pressed]="picked() === option"
              (click)="picked.set(option)"
            >
              {{ option }}
            </button>
          }
        </div>
        <button class="btn btn-primary mt-6" [disabled]="!picked()" (click)="submit()">
          {{
            answers().length + 1 === incident().questions.length
              ? 'Zatwierdź i zobacz wynik'
              : 'Zatwierdź i przejdź dalej'
          }}
        </button>
      } @else {
        <h2 class="mt-3 text-2xl" aria-live="polite">
          Wynik {{ score() }} / {{ answers().length }}
        </h2>
        <button class="btn btn-primary mt-5" (click)="next()">
          {{ state().index + 1 === total ? 'Rozpocznij serię ponownie' : 'Następne zdarzenie' }}
        </button>
        <ol class="divide-line mt-4 divide-y">
          @for (item of incident().questions; track item.prompt) {
            <li class="py-4">
              <h3>{{ item.prompt }}</h3>
              @if (answers()[$index] === item.correct) {
                <p class="text-good mt-2">Dobrze. {{ item.correct }}</p>
              } @else {
                <p class="text-bad mt-2">Twoja odpowiedź: {{ answers()[$index] }}</p>
                <p>Poprawna odpowiedź: {{ item.correct }}</p>
              }
              <p class="text-muted mt-2 text-sm">{{ item.reason }}</p>
            </li>
          }
        </ol>
      }
    </section>
    <p class="text-muted mt-4 text-sm">
      Zdarzenia i dane osób są fikcyjne. Wynik ćwiczenia nie wpływa na raport diagnostyczny.
    </p>
  </div>`,
})
export class IncidentComponent {
  readonly unknown = unknownAnswer;
  readonly total = incidents.length;
  readonly state = signal(restore());
  readonly picked = signal<string | null>(null);
  readonly incident = computed(() => incidents[this.state().index]);
  readonly answers = computed(() => this.state().answers ?? []);
  readonly question = computed(() => this.incident().questions[this.answers().length]);
  readonly options = computed(() => [
    ...shuffle(this.question().choices.filter((a) => a !== unknownAnswer)),
    unknownAnswer,
  ]);
  readonly score = computed(
    () => this.answers().filter((a, i) => a === this.incident().questions[i].correct).length,
  );
  begin() {
    if (this.state().answers === null) this.save({ ...this.state(), answers: [] });
  }
  submit() {
    const answer = this.picked();
    if (!answer || this.state().answers === null || !this.question()?.choices.includes(answer))
      return;
    this.save({ ...this.state(), answers: [...this.answers(), answer] });
  }
  next() {
    if (this.question()) return;
    this.save({ index: (this.state().index + 1) % this.total, answers: null });
  }
  private save(state: Progress) {
    this.picked.set(null);
    this.state.set(state);
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* Sesja działa też bez zapisu. */
    }
  }
}
