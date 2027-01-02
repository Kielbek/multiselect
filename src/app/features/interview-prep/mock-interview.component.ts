import { DatePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CRITERIA,
  DrawnQuestion,
  GRADES,
  Grades,
  INTERVIEW_AREAS,
  INTERVIEW_MAX,
  INTERVIEW_MIN,
  InterviewResult,
  areaPoints,
  drawInterview,
  interviewPoints,
  isResults,
  weakest,
} from '../../core/logic/interview';
import { StorageService } from '../../core/services/storage.service';

const KEPT_RESULTS = 20;
/** Dwie minuty na odpowiedź z dopytaniem to nasza wskazówka, a nie przepis. */
const TARGET_SECONDS = 120;

type Step = 'start' | 'question' | 'sheet' | 'result';

@Component({
  selector: 'app-mock-interview',
  imports: [DatePipe, RouterLink],
  host: { class: 'block space-y-5' },
  template: `
    @switch (step()) {
      @case ('start') {
        <section class="panel" aria-labelledby="mock-title">
          <h2 id="mock-title" class="text-xl">Próbna rozmowa</h2>
          <p class="mt-2 max-w-2xl">
            Czytasz pytanie i odpowiadasz na głos. Potem dostajesz dopytanie, tak jak przy
            prawdziwym stole. Na końcu oceniasz się w 15 kryteriach z urzędowego arkusza.
          </p>
          <div class="mt-5 flex flex-wrap gap-3">
            <button type="button" class="btn btn-primary" (click)="start('full')">
              Zacznij pełną próbę
            </button>
            <button type="button" class="btn" (click)="start('short')">Zacznij krótką próbę</button>
          </div>
          <p class="text-muted mt-3 text-sm">
            Pełna to 12 pytań i około 25 minut. Krótka to 4 pytania i około 10 minut.
          </p>
          <h3 class="mt-6">Jak ćwiczyć, żeby to coś dało</h3>
          <ul class="mt-2 list-disc space-y-1 pl-5">
            <li>Mów na głos, na siedząco, najlepiej do drugiej osoby.</li>
            <li>Włącz dyktafon w telefonie. Łatwiej ocenisz ton i tempo.</li>
            <li>Podawaj prawdziwe zdarzenia. Zmyśloną historię łatwo zgubić przy dopytaniu.</li>
          </ul>
        </section>

        <section class="panel" aria-labelledby="sheet-info">
          <h2 id="sheet-info" class="text-lg">Za co są punkty</h2>
          <p class="text-muted mt-1 text-sm">
            Zaliczasz od {{ min }} z {{ max }} punktów. Każde kryterium to od 1 do 4 punktów.
          </p>
          <dl class="divide-line mt-2 divide-y">
            @for (a of areas; track a.id) {
              <div class="flex items-baseline justify-between gap-4 py-3">
                <dt>{{ a.name }}</dt>
                <dd class="shrink-0 font-semibold tabular-nums">
                  {{ a.criteria.length }}–{{ a.criteria.length * 4 }}
                </dd>
              </div>
            }
          </dl>
          <a
            routerLink="/poradniki/rozmowa-kwalifikacyjna-policja"
            class="text-accent mt-2 inline-flex min-h-11 items-center underline"
            >Poradnik z przykładami odpowiedzi</a
          >
        </section>

        @if (results().length) {
          <section class="panel" aria-labelledby="past">
            <h2 id="past" class="text-lg">Twoje próby</h2>
            <ol class="divide-line mt-2 divide-y">
              @for (r of results(); track r.date) {
                <li class="flex items-baseline justify-between gap-4 py-3">
                  <span>{{ r.date | date: 'd.MM.yyyy, HH:mm' }}</span>
                  <span class="font-semibold tabular-nums">{{ points(r.grades) }} z {{ max }}</span>
                </li>
              }
            </ol>
          </section>
        }
      }

      @case ('question') {
        @let q = questions()[index()];
        <section class="panel" aria-labelledby="question">
          <div class="flex items-baseline justify-between gap-4 text-sm">
            <p class="font-medium">Pytanie {{ index() + 1 }} z {{ questions().length }}</p>
            <p class="text-muted tabular-nums" role="timer">{{ clock() }}</p>
          </div>
          <div class="bg-sunken mt-3 h-1.5 overflow-hidden rounded-full" aria-hidden="true">
            <div
              class="bg-accent h-full"
              [style.width.%]="((index() + 1) / questions().length) * 100"
            ></div>
          </div>
          <p class="text-muted mt-6 text-sm">{{ q.area }}</p>
          <h2 #heading id="question" tabindex="-1" class="mt-1 text-2xl outline-none">
            {{ q.text }}
          </h2>
          <div aria-live="polite">
            @if (followUp()) {
              <div class="border-accent bg-accent-soft mt-5 rounded-r-md border-l-4 p-4">
                <p class="text-sm font-medium">Dopytanie</p>
                <p class="mt-1 text-lg font-semibold">{{ q.followUp }}</p>
              </div>
            }
            @if (elapsed() >= target) {
              <p class="text-muted mt-4 text-sm">Mijają 2 minuty. Zakończ jednym zdaniem.</p>
            }
          </div>
          <div class="mt-8 flex flex-wrap gap-3">
            @if (!followUp()) {
              <button type="button" class="btn btn-primary" (click)="followUp.set(true)">
                Pokaż dopytanie
              </button>
            } @else {
              <button type="button" class="btn btn-primary" (click)="next()">
                {{ index() + 1 < questions().length ? 'Następne pytanie' : 'Przejdź do oceny' }}
              </button>
            }
            <button type="button" class="btn" (click)="step.set('start')">Przerwij</button>
          </div>
        </section>
      }

      @case ('sheet') {
        <section class="panel" aria-labelledby="sheet">
          <h2 #heading id="sheet" tabindex="-1" class="text-xl outline-none">Arkusz oceny</h2>
          <p class="mt-2 max-w-2xl">
            Oceń całą rozmowę, a nie jedno pytanie. Gdy się wahasz, daj niższą ocenę. Jeśli ktoś Cię
            słuchał, poproś tę osobę o wypełnienie arkusza.
          </p>
          <p class="mt-3 text-sm font-medium tabular-nums" aria-live="polite">
            Ocenione: {{ graded() }} z {{ criteriaCount }}
          </p>
        </section>
        @for (a of areas; track a.id) {
          <section class="panel" [attr.aria-labelledby]="'area-' + a.id">
            <h3 [id]="'area-' + a.id" class="text-lg">{{ a.name }}</h3>
            <div class="divide-line divide-y">
              @for (c of a.criteria; track c.id) {
                <fieldset class="min-w-0 py-5">
                  <legend class="float-left w-full font-semibold">{{ c.name }}</legend>
                  <p class="text-muted clear-both text-sm">{{ c.check }}</p>
                  <div class="mt-3 grid grid-cols-4 gap-2">
                    @for (g of scale; track g.value) {
                      <label
                        class="border-line has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-accent flex min-h-16 flex-col items-center justify-center rounded-md border px-1 py-2 text-center has-focus-visible:outline-2"
                      >
                        <input
                          type="radio"
                          class="sr-only"
                          [name]="c.id"
                          [value]="g.value"
                          [checked]="grades()[c.id] === g.value"
                          (change)="grade(c.id, g.value)"
                        />
                        <span class="text-lg leading-tight font-bold">{{ g.value }}</span>
                        <span class="text-xs leading-tight">{{ g.label }}</span>
                      </label>
                    }
                  </div>
                </fieldset>
              }
            </div>
          </section>
        }
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="graded() < criteriaCount"
            (click)="finish()"
          >
            Pokaż wynik
          </button>
          @if (graded() < criteriaCount) {
            <p class="text-muted text-sm">Oceń wszystkie kryteria, żeby zobaczyć wynik.</p>
          }
        </div>
      }

      @case ('result') {
        <section class="panel" aria-labelledby="score">
          <h2 #heading id="score" tabindex="-1" class="text-xl outline-none">Wynik próby</h2>
          <p class="mt-3 text-5xl font-bold tabular-nums">
            {{ total() }}<span class="text-muted text-2xl font-semibold"> / {{ max }}</span>
          </p>
          <p class="mt-3 font-semibold" [class]="total() >= min ? 'text-good' : 'text-bad'">
            {{
              total() >= min
                ? 'W tej próbie próg ' + min + ' punktów jest zaliczony.'
                : 'Do progu brakuje ' + (min - total()) + ' z ' + min + ' punktów.'
            }}
          </p>
          <p class="text-muted mt-2 text-sm">
            To ocena z ćwiczenia. Nie przewiduje, ile punktów przyzna prawdziwy zespół.
          </p>
          <dl class="mt-6 space-y-4">
            @for (a of areas; track a.id) {
              @let p = area(a);
              @let top = a.criteria.length * 4;
              <div>
                <div class="flex justify-between gap-4">
                  <dt>{{ a.name }}</dt>
                  <dd class="shrink-0 font-semibold tabular-nums">{{ p }} / {{ top }}</dd>
                </div>
                <div class="bg-sunken mt-1.5 h-2 overflow-hidden rounded-full" aria-hidden="true">
                  <div class="bg-accent h-full" [style.width.%]="(p / top) * 100"></div>
                </div>
              </div>
            }
          </dl>
        </section>

        @if (toImprove().length) {
          <section class="panel" aria-labelledby="improve">
            <h2 id="improve" class="text-lg">Nad czym popracować</h2>
            <ol class="divide-line mt-2 divide-y">
              @for (c of toImprove(); track c.id) {
                <li class="py-4">
                  <p class="font-semibold">{{ c.name }}</p>
                  <p class="mt-1">{{ c.exercise }}</p>
                </li>
              }
            </ol>
          </section>
        }

        <section class="panel" aria-labelledby="asked">
          <h2 id="asked" class="text-lg">Pytania z tej próby</h2>
          <p class="text-muted mt-1 text-sm">
            Ułożyliśmy je sami do kryteriów z arkusza. Nie pochodzą z prawdziwych rozmów.
          </p>
          <ol class="divide-line mt-2 divide-y">
            @for (q of questions(); track q.text) {
              <li class="py-3">
                <p class="font-medium">{{ q.text }}</p>
                <p class="text-muted mt-1 text-sm">Dopytanie: {{ q.followUp }}</p>
              </li>
            }
          </ol>
        </section>

        <div class="flex flex-wrap gap-3">
          <button type="button" class="btn btn-primary" (click)="start('full')">
            Nowa pełna próba
          </button>
          <button type="button" class="btn" (click)="step.set('start')">Wróć</button>
        </div>
      }
    }
  `,
})
export class MockInterviewComponent {
  private readonly storage = inject(StorageService);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly areas = INTERVIEW_AREAS;
  protected readonly scale = GRADES;
  protected readonly min = INTERVIEW_MIN;
  protected readonly max = INTERVIEW_MAX;
  protected readonly target = TARGET_SECONDS;
  protected readonly criteriaCount = CRITERIA.length;
  protected readonly points = interviewPoints;

  protected readonly step = signal<Step>('start');
  protected readonly questions = signal<DrawnQuestion[]>([]);
  protected readonly index = signal(0);
  protected readonly followUp = signal(false);
  protected readonly elapsed = signal(0);
  protected readonly grades = signal<Grades>({});
  protected readonly results = signal(
    this.storage.read<InterviewResult[]>('interview-results', [], isResults),
  );

  protected readonly graded = computed(() => Object.keys(this.grades()).length);
  protected readonly total = computed(() => interviewPoints(this.grades()));
  protected readonly toImprove = computed(() => weakest(this.grades()));
  protected readonly clock = computed(() => {
    const s = this.elapsed();
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });
  private startedAt = 0;

  constructor() {
    const timer = setInterval(() => {
      if (this.step() === 'question')
        this.elapsed.set(Math.floor((Date.now() - this.startedAt) / 1000));
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected area(a: (typeof INTERVIEW_AREAS)[number]): number {
    return areaPoints(a, this.grades());
  }

  protected start(mode: 'full' | 'short'): void {
    this.questions.update((last) =>
      drawInterview(
        mode,
        last.map((q) => q.text),
      ),
    );
    this.grades.set({});
    this.show(0);
  }

  protected next(): void {
    if (this.index() + 1 < this.questions().length) this.show(this.index() + 1);
    else this.go('sheet');
  }

  protected grade(id: string, value: number): void {
    this.grades.update((g) => ({ ...g, [id]: value }));
  }

  protected finish(): void {
    const result = { date: new Date().toISOString(), grades: this.grades() };
    this.results.update((list) => [result, ...list].slice(0, KEPT_RESULTS));
    this.storage.write('interview-results', this.results());
    this.go('result');
  }

  private show(index: number): void {
    this.index.set(index);
    this.followUp.set(false);
    this.elapsed.set(0);
    this.startedAt = Date.now();
    this.go('question');
  }

  /** Nowy ekran zaczyna się od góry, a czytnik od razu czyta nagłówek. */
  private go(step: Step): void {
    this.step.set(step);
    afterNextRender(
      () => {
        window.scrollTo({ top: 0 });
        this.heading()?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
