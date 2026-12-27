import { Component, OnDestroy, output, signal } from '@angular/core';
import { shuffle } from '../../core/logic/sampling';

// Współrzędne w układzie SVG 768 × 512. Każdy detal ma 150 × 100 jednostek.
const scenes = [
  {
    id: 18,
    title: 'Warszawa · tramwaj',
    file: 'City_of_Warsaw,Poland_in_2019.01.jpg',
    author: 'CAPTAIN RAJU',
    license: 'by-sa/4.0',
    details: [
      [21, 280],
      [140, 172],
      [207, 87],
      [367, 194],
      [320, 341],
      [509, 335],
      [558, 257],
      [137, 329],
    ],
  },
  {
    id: 90,
    title: 'Warszawa · Prosta i Towarowa',
    file: 'Warszawa_prosta_towarowa.jpg',
    author: 'Panek',
    license: 'by-sa/4.0',
    details: [
      [12, 106],
      [40, 269],
      [151, 313],
      [246, 328],
      [351, 144],
      [398, 248],
      [501, 296],
      [590, 343],
    ],
  },
  {
    id: 7185,
    details: [
      [26, 121],
      [159, 55],
      [220, 180],
      [340, 252],
      [445, 203],
      [537, 131],
      [462, 337],
      [553, 34],
    ],
  },
  {
    id: 7218,
    details: [
      [82, 275],
      [190, 158],
      [275, 56],
      [324, 204],
      [406, 133],
      [511, 211],
      [573, 129],
      [387, 299],
    ],
  },
  {
    id: 6801,
    details: [
      [39, 44],
      [31, 149],
      [143, 215],
      [297, 157],
      [428, 182],
      [520, 244],
      [504, 72],
      [608, 190],
    ],
  },
  {
    id: 7367,
    title: 'Kraków · Planty',
    file: '07367_Planty_krakowskie._Foto_Barbara_Maliszewska.jpg',
    author: 'Barbara Maliszewska',
    license: 'by-sa/3.0/pl',
    details: [
      [15, 248],
      [110, 354],
      [135, 189],
      [283, 201],
      [401, 201],
      [501, 138],
      [552, 246],
      [600, 50],
    ],
  },
  {
    id: 75,
    title: 'Warszawa · Łucka',
    file: 'Warsaw_Spire,_Lucka_Street_in_Warsaw.jpg',
    author: 'Wistula',
    license: 'by-sa/4.0',
    details: [
      [22, 220],
      [115, 298],
      [233, 212],
      [373, 118],
      [493, 282],
      [605, 219],
      [362, 367],
      [77, 65],
    ],
  },
  {
    id: 99,
    title: 'Kraków · przejście dla pieszych',
    file: '-Rainy_Day_in_Krak%C3%B3w-_(31730755238).jpg',
    author: 'Guido (MaSiCiu)',
    license: 'by/2.0',
    details: [
      [35, 370],
      [292, 290],
      [368, 203],
      [450, 241],
      [521, 97],
      [579, 243],
      [565, 337],
      [255, 390],
    ],
  },
  {
    id: 7025,
    details: [
      [15, 50],
      [55, 193],
      [156, 255],
      [273, 122],
      [315, 265],
      [402, 152],
      [518, 223],
      [552, 54],
    ],
  },
  {
    id: 7076,
    details: [
      [46, 46],
      [162, 32],
      [77, 210],
      [327, 52],
      [451, 49],
      [309, 230],
      [480, 362],
      [603, 208],
    ],
  },
];
const ids = scenes.map((_, i) => i);
export function photoDeck(previous = -1) {
  const deck = shuffle(ids);
  if (deck[deck.length - 1] === previous) deck.unshift(deck.pop()!);
  return deck;
}
export function photoRound(original: number, same = Math.random() < 0.5) {
  const source = same ? original : shuffle(ids.filter((i) => i !== original))[0];
  const [x, y] = shuffle(scenes[source].details)[0];
  return { original, source, x, y };
}

function frame(x = 8, y = 6, width = 750, height = 500) {
  return [x, y, width, height].join(' ');
}

@Component({
  selector: 'app-photo',
  template: ` @if (phase() === 'ready') {
      <p>
        Przez 8 sekund oglądasz zdjęcie. Potem zobaczysz fragment powiększony pięciokrotnie.
        Zdecyduj, czy pochodzi z tego zdjęcia.
      </p>
      <p class="text-muted mt-3 text-sm">
        Przyjrzyj się otoczeniu z perspektywy pieszego. Zapamiętaj położenie pojazdów, znaków i
        innych szczegółów.
      </p>
      @for (item of photos; track item.id) {
        <img hidden alt="" [src]="item.url" (load)="onLoad()" (error)="failed.set(true)" />
      }
      @if (failed()) {
        <p role="alert">Nie udało się wczytać zdjęć. Odśwież stronę, aby spróbować ponownie.</p>
      } @else {
        <button class="btn btn-primary mt-5" [disabled]="!loaded()" (click)="start()">
          {{ loaded() ? 'Pokaż zdjęcie' : 'Wczytywanie…' }}
        </button>
      }
    } @else {
      <p class="font-semibold" aria-live="polite">
        {{
          phase() === 'show'
            ? 'Zapamiętaj szczegóły zdjęcia'
            : 'Czy to fragment poprzedniego zdjęcia?'
        }}
      </p>
      <div class="my-4 aspect-[3/2] overflow-hidden rounded-md">
        <svg
          class="block size-full"
          [attr.viewBox]="phase() === 'show' ? frame() : frame(task.x, task.y, 150, 100)"
          role="img"
          [attr.aria-label]="phase() === 'show' ? 'Scena do zapamiętania' : 'Powiększony fragment'"
        >
          <image
            [attr.href]="photos[phase() === 'show' ? task.original : task.source].url"
            width="768"
            height="512"
            [attr.preserveAspectRatio]="
              photos[phase() === 'show' ? task.original : task.source].fit
            "
          />
        </svg>
      </div>
      @if (phase() === 'show') {
        <div class="bg-sunken h-1.5 overflow-hidden rounded-full">
          <div class="timer bg-accent h-full"></div>
        </div>
        <button class="btn mt-4" (click)="reveal()">Pokaż fragment teraz</button>
      } @else if (phase() === 'ask') {
        <div class="grid grid-cols-2 gap-3">
          <button class="btn" (click)="answer(true)">Tak</button
          ><button class="btn" (click)="answer(false)">Nie</button>
        </div>
      } @else {
        <p role="status">
          <strong>{{ correct() ? 'Dobrze!' : 'Błędna odpowiedź.' }}</strong>
          {{
            task.original === task.source
              ? 'To fragment zapamiętanego zdjęcia.'
              : 'Fragment pochodzi z innego zdjęcia.'
          }}
        </p>
        <div class="mt-4 grid gap-3" [class.sm:grid-cols-2]="task.original !== task.source">
          @for (id of comparison(); track id) {
            <figure>
              <figcaption class="mb-2 text-sm font-medium">
                {{ id === task.original ? 'Zdjęcie do zapamiętania' : 'Źródło fragmentu' }}
              </figcaption>
              <svg class="block aspect-[3/2] w-full rounded-md" [attr.viewBox]="frame()">
                <image
                  [attr.href]="photos[id].url"
                  width="768"
                  height="512"
                  [attr.preserveAspectRatio]="photos[id].fit"
                />
                @if (id === task.source) {
                  <g [attr.transform]="'translate(' + task.x + ' ' + task.y + ')'" fill="none">
                    <rect width="150" height="100" stroke="#132035" stroke-width="12" />
                    <rect width="150" height="100" stroke="#ffdf4f" stroke-width="7" />
                  </g>
                }
              </svg>
            </figure>
          }
        </div>
        <button class="btn btn-primary mt-5" (click)="start()">Następne zdjęcie</button>
      }
    }
    @if (phase() === 'ready' || phase() === 'done') {
      <details class="text-muted mt-5 text-xs leading-6">
        <summary>Fotografie i licencje</summary>
        <p>
          Wikimedia Commons. Zdjęcia skadrowano i powiększono fragmenty. Dla każdego kadru
          obowiązuje licencja zdjęcia.
        </p>
        @for (item of photos; track item.id) {
          <p>
            <a class="underline" [href]="item.source">{{ item.title }}</a> · {{ item.author }} ·
            <a
              class="underline"
              [href]="'https://creativecommons.org/licenses/' + item.license + '/'"
              >{{ item.licenseName }}</a
            >
          </p>
        }
      </details>
    }`,
  styles: `
    .timer {
      transform-origin: left;
      animation: count 8s linear forwards;
    }
    @keyframes count {
      to {
        transform: scaleX(0);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .timer {
        animation-timing-function: steps(8);
      }
    }
  `,
})
export class PhotoComponent implements OnDestroy {
  readonly answered = output<boolean>();
  readonly photos = scenes.map((scene) => {
    const { id } = scene;
    const license = scene.license ?? 'by-sa/3.0/pl';
    return {
      id,
      title: scene.title ?? 'Kraków · ' + id + 'vik',
      author: scene.author ?? 'Barbara Maliszewska',
      license,
      licenseName: 'CC ' + license.replaceAll('/', ' ').toUpperCase(),
      url:
        '/assets/' +
        (scene.title?.startsWith('Warszawa') ? 'warszawa' : 'krakow') +
        '-' +
        id +
        '.jpg',
      source:
        'https://commons.wikimedia.org/wiki/File:' +
        (scene.file ?? id + 'vik_Krak%C3%B3w_w_obr%C4%99bie_Plant._Foto_Barbara_Maliszewska.jpg'),
      fit: id === 75 ? 'xMidYMax slice' : 'xMidYMid slice',
    };
  });
  private loadedCount = 0;
  onLoad() {
    if (++this.loadedCount === this.photos.length) this.loaded.set(true);
  }
  readonly loaded = signal(false);
  readonly failed = signal(false);
  readonly phase = signal<'ready' | 'show' | 'ask' | 'done'>('ready');
  readonly correct = signal(false);
  readonly frame = frame;
  private deck = photoDeck();
  task = photoRound(this.deck.pop()!);
  private timer?: ReturnType<typeof setTimeout>;
  comparison() {
    return this.task.original === this.task.source
      ? [this.task.original]
      : [this.task.original, this.task.source];
  }
  start() {
    if (!this.loaded() || !['ready', 'done'].includes(this.phase())) return;
    if (this.phase() === 'done') {
      if (!this.deck.length) this.deck = photoDeck(this.task.original);
      this.task = photoRound(this.deck.pop()!);
    }
    this.phase.set('show');
    this.timer = setTimeout(() => this.reveal(), 8000);
  }
  reveal() {
    if (this.phase() !== 'show') return;
    clearTimeout(this.timer);
    this.phase.set('ask');
  }
  answer(yes: boolean) {
    if (this.phase() !== 'ask') return;
    this.phase.set('done');
    this.correct.set(yes === (this.task.original === this.task.source));
    this.answered.emit(this.correct());
  }
  ngOnDestroy() {
    clearTimeout(this.timer);
  }
}
