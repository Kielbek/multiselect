import { PhotoComponent } from './photo.component';
import { Component, input, signal, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { shuffle } from '../../core/logic/sampling';

@Component({
  selector: 'app-cube',
  host: { class: 'block' },
  template: `<svg
    viewBox="0 0 120 132"
    class="w-full"
    role="img"
    [attr.aria-label]="'Góra ' + faces()[0] + ', lewa ' + faces()[1] + ', prawa ' + faces()[2]"
  >
    <g stroke="#193957" stroke-width="1.6" stroke-linejoin="round">
      <path fill="#f3f9ff" d="M60 4 114 34 60 64 6 34Z" />
      <path fill="#b9d5f3" d="M6 34 60 64V128L6 98Z" />
      <path fill="#81afe2" d="M60 64 114 34V98L60 128Z" />
    </g>
    @for (face of faces(); track $index) {
      <g [attr.transform]="planes[$index]" fill="#102945">
        @for (point of dots[face]; track point) {
          <circle
            [attr.cx]="(point % 3) * 13 - 13"
            [attr.cy]="((point - (point % 3)) / 3) * 13 - 13"
            r="4.6"
          />
        }
      </g>
    }
  </svg>`,
})
class CubeComponent {
  readonly faces = input.required<number[]>();
  // Wspólny wierzchołek jest w prawym dolnym rogu lokalnego układu każdej ściany.
  protected readonly planes = [
    'matrix(.9 .5 -.9 .5 60 34)',
    'matrix(0 -1 .9 .5 33 81)',
    'matrix(-.9 .5 0 -1 87 81)',
  ];
  protected readonly dots = [
    [],
    [4],
    [0, 8],
    [0, 4, 8],
    [0, 2, 6, 8],
    [0, 2, 4, 6, 8],
    [0, 2, 3, 5, 6, 8],
  ];
}

// Obrót o 120° wokół przekątnej bryły zachowuje cykliczną kolejność ścian.
export function cubeRound() {
  const [a, b, c] = shuffle([1, 2, 3, 4, 5, 6]);
  const answer = Math.random() < 0.5 ? [c, a, b] : [b, c, a];
  return { model: [a, b, c], answer, options: shuffle([answer, [a, c, b], [b, a, c], [c, b, a]]) };
}

@Component({
  selector: 'app-visual',
  imports: [RouterLink, CubeComponent, PhotoComponent],
  template: ` <div class="page max-w-3xl!">
    <a routerLink="/pulpit" class="text-accent text-sm font-medium">← Pulpit</a>
    <h1 class="mt-4 text-3xl">Trening wzrokowy</h1>
    <p class="text-muted mt-2">
      Ćwicz we własnym tempie. Wynik tej serii nie wpływa na raport diagnostyczny.
    </p>
    <div class="mt-6 flex flex-wrap gap-2">
      @for (tab of tabs; track tab.id) {
        <button
          class="btn px-3"
          [class.btn-primary]="mode() === tab.id"
          [attr.aria-pressed]="mode() === tab.id"
          (click)="switchMode(tab.id)"
        >
          {{ tab.label }}
        </button>
      }
    </div>
    <section class="panel mt-4">
      <div class="mb-5 flex items-center justify-between gap-2">
        <h2 class="text-lg">
          {{
            mode() === 'photo'
              ? 'Rozpoznaj fragment'
              : mode() === 'cube'
                ? 'Obrót sześcianu'
                : 'Zapamiętaj układ'
          }}
        </h2>
        <span class="text-muted text-sm tabular-nums"
          >Trafienia {{ score() }} / {{ attempts() }}</span
        >
      </div>
      @if (mode() === 'photo') {
        <app-photo (answered)="count($event)" />
      } @else if (mode() === 'cube') {
        <p>
          Który sześcian pokazuje te same trzy ściany po obrocie? Zwróć uwagę na kolejność ścian
          wokół wspólnego narożnika.
        </p>
        <app-cube class="mx-auto my-5 w-32" [faces]="round().model" />
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          @for (option of round().options; track $index) {
            <button
              class="border-line rounded-lg border-2 p-2 enabled:hover:border-accent"
              [disabled]="result() !== null"
              (click)="choose(option)"
              [class.border-good!]="result() !== null && option === round().answer"
              [class.border-bad!]="result() === false && option === choice()"
            >
              <app-cube class="mx-auto max-w-24" [faces]="option" />
              {{ 'ABCD'[$index] }}
            </button>
          }
        </div>
      } @else {
        <p aria-live="polite">
          {{
            phase() === 'ready'
              ? 'Przez 5 sekund zobaczysz pięć zaznaczonych pól. Po ich zniknięciu odtwórz układ.'
              : phase() === 'show'
                ? 'Zapamiętaj pięć pól.'
                : result() === null
                  ? 'Zaznacz pięć pól. Wybrano ' + selected().length + ' z 5.'
                  : '✓ trafienie · × błędny wybór · ○ pominięte'
          }}
        </p>
        <div class="mx-auto my-5 grid max-w-xs grid-cols-4 gap-2">
          @for (i of cells; track i) {
            <button
              class="bg-sunken aspect-square rounded-md text-xl font-bold"
              [disabled]="phase() !== 'recall' || result() !== null"
              [attr.aria-label]="'Pole ' + (i + 1)"
              [attr.aria-pressed]="selected().includes(i)"
              [class.bg-primary!]="
                phase() === 'show' ? pattern.includes(i) : selected().includes(i)
              "
              [class.text-primary-ink!]="phase() === 'show' || selected().includes(i)"
              (click)="toggle(i)"
            >
              {{ mark(i) }}
            </button>
          }
        </div>
        @if (phase() === 'ready') {
          <button class="btn btn-primary" (click)="start()">Pokaż układ</button>
        } @else if (phase() === 'recall' && result() === null) {
          <button class="btn btn-primary" [disabled]="selected().length !== 5" (click)="check()">
            Sprawdź
          </button>
        }
      }
      @if (result() !== null) {
        <p role="status" class="mt-5">
          <strong>{{ result() ? 'Dobrze!' : 'Spróbuj ponownie.' }}</strong>
          @if (mode() === 'cube') {
            Poprawna odpowiedź to {{ 'ABCD'[round().options.indexOf(round().answer)] }}. Ściany w
            kolejności góra, lewa, prawa mają po obrocie {{ round().answer.join(', ') }} oczek.
            Pozostałe układy odwracają kolejność.
          } @else {
            Trafione pola: {{ hits() }} z 5.
          }
        </p>
        <button class="btn btn-primary mt-4" (click)="next()">Następne zadanie</button>
      }
    </section>
  </div>`,
})
export class VisualComponent implements OnDestroy {
  readonly tabs = [
    { id: 'memory', label: 'Pamięć' },
    { id: 'cube', label: 'Obrót bryły' },
    { id: 'photo', label: 'Zdjęcia' },
  ] as const;
  readonly mode = signal<'memory' | 'cube' | 'photo'>('memory');
  readonly round = signal(cubeRound());
  readonly choice = signal<number[] | null>(null);
  readonly phase = signal<'ready' | 'show' | 'recall'>('ready');
  readonly cells = Array.from({ length: 16 }, (_, i) => i);
  pattern: number[] = [];
  readonly selected = signal<number[]>([]);
  readonly result = signal<boolean | null>(null);
  readonly score = signal(0);
  readonly attempts = signal(0);
  private timer?: ReturnType<typeof setTimeout>;
  ngOnDestroy() {
    clearTimeout(this.timer);
  }
  switchMode(mode: (typeof this.tabs)[number]['id']) {
    if (this.mode() === mode) return;
    this.mode.set(mode);
    this.next();
  }
  next() {
    clearTimeout(this.timer);
    this.result.set(null);
    this.choice.set(null);
    this.selected.set([]);
    this.phase.set('ready');
    if (this.mode() === 'cube') this.round.set(cubeRound());
  }
  start() {
    if (this.phase() !== 'ready') return;
    this.pattern = shuffle(this.cells).slice(0, 5);
    this.phase.set('show');
    this.timer = setTimeout(() => this.phase.set('recall'), 5000);
  }
  toggle(i: number) {
    this.selected.update((list) =>
      list.includes(i) ? list.filter((x) => x !== i) : list.length < 5 ? [...list, i] : list,
    );
  }
  mark(i: number) {
    const picked = this.selected().includes(i);
    if (this.result() !== null)
      return this.pattern.includes(i) ? (picked ? '✓' : '○') : picked ? '×' : '';
    return (this.phase() === 'show' ? this.pattern.includes(i) : picked) ? '●' : '';
  }
  hits() {
    return this.selected().filter((i) => this.pattern.includes(i)).length;
  }
  check() {
    if (this.selected().length === 5) this.record(this.hits() === 5);
  }
  choose(option: number[]) {
    if (this.result() !== null) return;
    this.choice.set(option);
    this.record(option === this.round().answer);
  }
  private record(ok: boolean) {
    if (this.result() !== null) return;
    this.result.set(ok);
    this.count(ok);
  }
  protected count(ok: boolean) {
    this.attempts.update((n) => n + 1);
    if (ok) this.score.update((n) => n + 1);
  }
}
