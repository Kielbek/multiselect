import {
  Component,
  DOCUMENT,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SceneComponent } from '../../shared/ui/scene.component';
import { plural } from '../../shared/ui/format';
import { QUESTIONS, ROLES, parseAnswers, rank, reasons } from './quiz';

const KEY = 'mst.quiz2';

@Component({
  selector: 'app-quiz',
  imports: [RouterLink, SceneComponent],
  template: `
    <div class="page">
      @if (result(); as r) {
        <h1 class="text-2xl">Które stanowisko w Policji do Ciebie pasuje?</h1>
        <section class="mt-5 space-y-5" aria-label="Wynik quizu">
          <div class="panel grid gap-6 overflow-hidden p-0! lg:grid-cols-2">
            <app-scene class="h-48 overflow-hidden sm:h-72 lg:h-full" [name]="r.top.art" />
            <div class="p-5 max-lg:pt-0! sm:p-8">
              <p class="text-muted">Najbardziej pasuje do Ciebie</p>
              <h2 #heading tabindex="-1" class="mt-1 text-3xl outline-none sm:text-4xl">
                {{ r.top.name }}
              </h2>
              <p class="mt-3 text-lg">{{ r.top.why }}</p>
              <dl class="border-line mt-5 border-t">
                <div class="border-line flex justify-between gap-4 border-b py-2.5">
                  <dt>Staż na stanowisko</dt>
                  <dd class="font-bold">{{ r.top.years }}</dd>
                </div>
                <div class="border-line flex justify-between gap-4 border-b py-2.5">
                  <dt>Szkolenie</dt>
                  <dd class="font-bold">{{ r.top.training }}</dd>
                </div>
              </dl>
              <div class="mt-6 flex flex-wrap gap-3">
                <a [routerLink]="guide(r.top.slug)" class="btn btn-primary max-sm:w-full"
                  >Zobacz, jak tam trafić</a
                >
                <button type="button" class="btn max-sm:w-full" (click)="share(r.top.name)">
                  Wyślij znajomym
                </button>
              </div>
              <p class="text-muted text-sm" [class.mt-3]="shared()" role="status">{{ shared() }}</p>
            </div>
          </div>

          <div class="grid gap-5 lg:grid-cols-2">
            <section class="panel" aria-labelledby="why">
              <h3 id="why" class="text-xl">Dlaczego taki wynik</h3>
              <p class="text-muted mt-1">Te Twoje odpowiedzi pasują do tej służby:</p>
              <ul class="mt-3 space-y-3">
                @for (x of r.reasons; track x.ask) {
                  <li>
                    <span class="text-muted block text-sm">{{ x.ask }}</span>
                    <span class="font-medium">{{ x.text }}</span>
                  </li>
                }
              </ul>
            </section>
            <section class="panel" aria-labelledby="scores">
              <h3 id="scores" class="text-xl">Jak wypadły wszystkie</h3>
              <ol class="mt-2">
                @for (x of r.all; track x.role.id) {
                  <li>
                    <a
                      [routerLink]="guide(x.role.slug)"
                      class="group grid min-h-11 grid-cols-[1fr_auto] items-center gap-x-4 py-1.5"
                    >
                      <span class="group-hover:text-accent group-hover:underline">{{
                        x.role.name
                      }}</span>
                      <span class="text-muted text-sm tabular-nums">{{ points(x.points) }}</span>
                      <span
                        class="bg-sunken col-span-2 mt-1 h-2 overflow-hidden rounded-full"
                        aria-hidden="true"
                      >
                        <span
                          class="block h-full rounded-full"
                          [class]="$first ? 'bg-primary' : 'bg-series'"
                          [style.width.%]="(x.points / max) * 100"
                        ></span>
                      </span>
                    </a>
                  </li>
                }
              </ol>
            </section>
            <section class="panel" aria-labelledby="day">
              <h3 id="day" class="text-xl">Co się tam robi</h3>
              <ul class="mt-3 list-disc space-y-1.5 pl-5">
                @for (t of r.top.day; track t) {
                  <li>{{ t }}</li>
                }
              </ul>
            </section>
            <section class="panel" aria-labelledby="hard">
              <h3 id="hard" class="text-xl">Co bywa trudne</h3>
              <ul class="mt-3 list-disc space-y-1.5 pl-5">
                @for (t of r.top.hard; track t) {
                  <li>{{ t }}</li>
                }
              </ul>
            </section>
          </div>

          <section class="block-lead" aria-labelledby="next">
            <h3 id="next" class="text-xl">Co zrobić teraz</h3>
            <ol class="mt-3 max-w-3xl list-decimal space-y-2 pl-5">
              <li>{{ r.top.now }}</li>
              <li>
                Przejdź rekrutację. Zwykle każda z tych dróg zaczyna się od tych samych testów.
              </li>
              <li>Dalsza droga. {{ r.top.path }}</li>
            </ol>
            <div class="mt-5 flex flex-wrap gap-3">
              <a routerLink="/testy" class="btn btn-primary max-sm:w-full">Zrób próbny test</a>
              <button type="button" class="btn max-sm:w-full" (click)="restart()">
                Zacznij quiz od nowa
              </button>
            </div>
          </section>
        </section>
      } @else {
        <div class="grid items-start gap-6 lg:grid-cols-[5fr_6fr] lg:gap-14">
          <div class="lg:pt-6">
            <h1 class="text-3xl leading-tight sm:text-5xl sm:leading-none">
              Które stanowisko w Policji do Ciebie pasuje?
            </h1>
            <p class="text-muted mt-4 text-lg" [class.max-lg:hidden]="step()">
              Odpowiedz na {{ total }} krótkich pytań. Zobaczysz, co do Ciebie pasuje, dlaczego i
              jak tam trafić.
            </p>
            <app-scene
              class="mt-8 block h-64 overflow-hidden rounded-lg max-lg:hidden"
              name="sciezki"
            />
          </div>
          <section class="panel p-5! sm:p-8!" aria-label="Quiz">
            <div class="flex min-h-11 items-center justify-between gap-4">
              <p class="text-muted text-sm">Pytanie {{ step() + 1 }} z {{ total }}</p>
              @if (step()) {
                <button type="button" class="text-accent min-h-11 underline" (click)="back()">
                  Wróć
                </button>
              }
            </div>
            <div class="bg-sunken mt-1 h-1.5 overflow-hidden rounded-full" aria-hidden="true">
              <div
                class="bg-primary h-full rounded-full transition-[width]"
                [style.width.%]="((step() + 1) / total) * 100"
              ></div>
            </div>
            <h2 #heading tabindex="-1" class="mt-5 text-2xl outline-none lg:min-h-16">
              {{ question().text }}
            </h2>
            <div class="mt-4 grid gap-3">
              @for (o of question().options; track o.text) {
                <button
                  type="button"
                  class="border-control bg-surface hover:border-accent hover:bg-accent-soft flex min-h-14 items-center gap-3 rounded-md border px-4 py-2.5 text-left font-medium transition-colors"
                  (click)="pick($index)"
                >
                  <span
                    class="bg-accent-soft text-accent grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold"
                    aria-hidden="true"
                    >{{ 'ABCD'[$index] }}</span
                  >
                  {{ o.text }}
                </button>
              }
            </div>
          </section>
        </div>

        <section class="mt-14" aria-labelledby="roles">
          <h2 id="roles" class="text-3xl">Stanowiska w quizie</h2>
          <ul class="mt-5 grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (r of roles; track r.id) {
              <li>
                <a [routerLink]="guide(r.slug)" class="group flex items-center gap-4 sm:block">
                  <app-scene
                    class="h-21 w-28 shrink-0 overflow-hidden rounded-lg sm:h-44 sm:w-full"
                    [name]="r.art"
                  />
                  <span class="block sm:mt-3">
                    <span
                      class="group-hover:text-accent block text-lg font-bold group-hover:underline"
                      >{{ r.name }}</span
                    >
                    <span class="text-muted block">{{ r.path }}</span>
                  </span>
                </a>
              </li>
            }
          </ul>
        </section>
      }

      <section class="mt-12 max-w-3xl" aria-labelledby="how">
        <h2 id="how" class="text-3xl">Jak to działa</h2>
        <p class="mt-3">
          Każda odpowiedź daje 2 punkty jednemu stanowisku i 1 punkt drugiemu. Wygrywa to, które
          zbierze najwięcej. To zabawa i podpowiedź, co poczytać. Nie jest to test psychologiczny i
          nie ma związku z rekrutacją. Odpowiedzi zostają w Twojej przeglądarce.
        </p>
        <p class="mt-3">
          Staż i szkolenia pochodzą z rozporządzenia opisanego w poradniku
          <a routerLink="/poradniki/stanowiska-w-policji" class="text-accent underline"
            >stanowiska w Policji</a
          >. Osobne formacje, takie jak CBZC, znajdziesz w dziale
          <a routerLink="/jednostki" class="text-accent underline">jednostki</a>.
        </p>
      </section>
    </div>
  `,
})
export class QuizComponent {
  private readonly document = inject(DOCUMENT);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly roles = ROLES;
  protected readonly total = QUESTIONS.length;
  /** Najwięcej punktów, ile może zebrać jedno stanowisko. */
  protected readonly max = QUESTIONS.length * 2;
  protected readonly answers = signal<number[]>([]);
  protected readonly shared = signal('');

  protected readonly step = computed(() => this.answers().length);
  protected readonly done = computed(() => this.step() === this.total);
  protected readonly question = computed(() => QUESTIONS[this.step()]);
  protected readonly result = computed(() => {
    if (!this.done()) return null;
    const all = rank(this.answers());
    const top = all[0].role;
    return { top, all, reasons: reasons(this.answers(), top.id).slice(0, 5) };
  });

  constructor() {
    // Po powrocie z poradnika wynik ma dalej być na ekranie.
    afterNextRender(() => {
      try {
        const saved = parseAnswers(sessionStorage.getItem(KEY));
        if (saved.length && !this.step()) this.answers.set(saved);
      } catch {
        // Bez pamięci przeglądarki quiz działa, tylko nie pamięta odpowiedzi.
      }
    });
  }

  protected points = (n: number) => plural(n, 'punkt', 'punkty', 'punktów');

  protected guide(slug: string): string {
    return `/poradniki/${slug}`;
  }

  protected pick(i: number): void {
    this.set([...this.answers(), i]);
  }
  protected back(): void {
    this.set(this.answers().slice(0, -1));
  }
  protected restart(): void {
    this.set([]);
  }

  private set(answers: number[]): void {
    this.answers.set(answers);
    this.shared.set('');
    try {
      sessionStorage.setItem(KEY, JSON.stringify(answers));
    } catch {
      // Jak wyżej.
    }
    // Czytnik ekranu i klawiatura mają przejść do nowego pytania albo wyniku.
    setTimeout(() => {
      const el = this.heading()?.nativeElement;
      el?.focus({ preventScroll: true });
      if (this.done()) this.document.defaultView?.scrollTo({ top: 0 });
    });
  }

  protected async share(name: string): Promise<void> {
    const url = this.document.location.origin + this.document.location.pathname;
    const text = `Mój wynik w quizie o stanowiskach w Policji: ${name}. Sprawdź swój.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Quiz: stanowiska w Policji', text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      this.shared.set('Skopiowano. Wklej w wiadomości.');
    } catch (e) {
      // Zamknięcie okna udostępniania to nie błąd.
      if ((e as Error)?.name !== 'AbortError')
        this.shared.set(`Nie udało się skopiować. Wyślij ten adres: ${url}`);
    }
  }
}
