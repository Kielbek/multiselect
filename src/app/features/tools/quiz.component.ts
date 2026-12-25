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
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { SceneComponent } from '../../shared/ui/scene.component';
import { QUESTIONS, ROLES, parseAnswers, rank } from './quiz';

const KEY = 'mst.quiz';

@Component({
  selector: 'app-quiz',
  imports: [RouterLink, SceneComponent],
  template: `
    <div class="page">
      <h1 class="max-w-3xl text-4xl leading-none sm:text-6xl">
        Które stanowisko w Policji do Ciebie pasuje?
      </h1>
      @if (!done()) {
        <p class="text-muted mt-4 max-w-2xl text-lg">
          Siedem krótkich pytań. Na końcu zobaczysz stanowisko, wymagania i drogę do niego.
        </p>
      }

      <section class="mt-8" aria-label="Quiz">
        @if (result(); as r) {
          <div class="panel grid gap-6 p-0! overflow-hidden lg:grid-cols-2">
            <app-scene class="h-52 overflow-hidden sm:h-72 lg:h-full" [name]="r.top.art" />
            <div class="p-5 sm:p-8 max-lg:pt-0!">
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
              <p class="mt-4">{{ r.top.path }}</p>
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

          <div class="mt-5 grid gap-5 lg:grid-cols-2">
            <div class="panel flex flex-col items-start">
              <h3 class="text-xl">Na drugim miejscu: {{ r.second.name }}</h3>
              <p class="mt-2 mb-4">{{ r.second.why }}</p>
              <a [routerLink]="guide(r.second.slug)" class="btn mt-auto">Przeczytaj poradnik</a>
            </div>
            <div class="block-lead flex flex-col items-start">
              <h3 class="text-xl">Pierwszy krok jest wspólny</h3>
              <p class="mt-2 mb-4">
                Na każde z tych stanowisk trzeba przejść rekrutację. Test wiedzy ma 40 pytań, a 10
                możesz zrobić od razu.
              </p>
              <button
                type="button"
                class="btn btn-primary mt-auto"
                (click)="launcher.free('mini-knowledge')"
              >
                Zrób 10 pytań
              </button>
            </div>
          </div>
          <button type="button" class="btn mt-5" (click)="restart()">Zacznij od nowa</button>
        } @else {
          <div class="panel max-w-2xl p-5! sm:p-8!">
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
            <h2 #heading tabindex="-1" class="mt-5 text-2xl outline-none">{{ question().text }}</h2>
            <div class="mt-5 grid gap-3">
              @for (o of question().options; track o.text) {
                <button
                  type="button"
                  class="border-control bg-surface hover:border-accent hover:bg-accent-soft min-h-14 rounded-md border px-4 py-3 text-left font-medium transition-colors"
                  (click)="pick($index)"
                >
                  {{ o.text }}
                </button>
              }
            </div>
          </div>
        }
      </section>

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
  protected readonly launcher = inject(SessionLauncherService);
  private readonly document = inject(DOCUMENT);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly roles = ROLES;
  protected readonly total = QUESTIONS.length;
  protected readonly answers = signal<number[]>([]);
  protected readonly shared = signal('');

  protected readonly step = computed(() => this.answers().length);
  protected readonly done = computed(() => this.step() === this.total);
  protected readonly question = computed(() => QUESTIONS[this.step()]);
  protected readonly result = computed(() => {
    if (!this.done()) return null;
    const [top, second] = rank(this.answers());
    return { top: top.role, second: second.role };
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
