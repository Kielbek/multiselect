import { Component, input } from '@angular/core';

export type Art =
  'cards' | 'sheet' | 'folder' | 'signpost' | 'plug' | 'mail' | 'chairs' | 'timer' | 'calendar';

/**
 * Ilustracje rysowane w kodzie. Światło pada z lewej góry, więc prawa i dolna płaszczyzna
 * każdego przedmiotu jest ciemniejsza. Kolory biorą się ze zmiennych --il-* w styles.css.
 */
@Component({
  selector: 'app-art',
  host: { class: 'block' },
  styles: `
    .g {
      fill: var(--il-ground);
    }
    .s {
      fill: var(--il-shadow);
    }
    .p {
      fill: var(--il-paper);
    }
    .q {
      fill: var(--il-paper-2);
    }
    .l {
      fill: var(--il-line);
    }
    .n {
      fill: var(--il-navy);
    }
    .m {
      fill: var(--il-navy-2);
    }
    .b {
      fill: var(--il-blue);
    }
    .c {
      fill: var(--il-blue-2);
    }
    .o {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .ob {
      stroke: var(--il-blue);
    }
    .on {
      stroke: var(--il-navy);
    }
    .ol {
      stroke: var(--il-line);
    }
    .op {
      stroke: var(--il-paper);
    }
  `,
  template: `
    <svg viewBox="0 0 240 160" class="block h-auto w-full" aria-hidden="true">
      <circle class="g" cx="120" cy="76" r="68" />
      <ellipse class="s" cx="120" cy="146" rx="84" ry="6" />
      @switch (name()) {
        @case ('cards') {
          <path class="l" d="m58 58 92-16 14 82-92 16z" />
          <path class="q" d="m62 48 96-6 6 88-96 6z" />
          <path class="p" d="M70 38h100v92H70z" />
          <path class="q" d="M162 38h8v92H70v-8h92z" />
          <path class="b" d="M136 28h18v50l-9-8-9 8z" />
          <path class="c" d="M136 28h7v44l-7 6z" />
          <path class="l" d="M82 52h40v5H82zM82 64h30v5H82z" />
          <path class="n" d="M82 84h14v14H82zM96 84h14v14H96zM96 98h14v14H96z" />
          <path class="m" d="M82 84h14v5H82zM96 84h14v5H96z" />
        }
        @case ('sheet') {
          <path class="q" d="m72 32 86-8 8 108-86 8z" />
          <path class="p" d="M66 26h88v112H66z" />
          <path class="q" d="M147 26h7v112H66v-7h81z" />
          <path class="n" d="M66 26h88v14H66z" />
          <path class="m" d="M66 26h88v5H66z" />
          @for (y of [54, 74, 94]; track y) {
            <path class="g" [attr.d]="'M76 ' + y + 'h12v12H76z'" />
            <path class="o ob" stroke-width="3.5" [attr.d]="'m79 ' + (y + 6) + ' 3 3.5 7-9'" />
            <path class="l" [attr.d]="'M96 ' + (y + 3) + 'h' + (y === 74 ? 28 : 38) + 'v5H96z'" />
          }
          <path class="g" d="M76 114h12v10H76z" />
          <path class="l" d="M96 116h20v5H96z" />
          <g transform="rotate(38 158 92)">
            <path class="b" d="M151 50h14v62h-14z" />
            <path class="c" d="M151 50h5v62h-5z" />
            <path class="n" d="M151 42h14v8h-14z" />
            <path class="p" d="M151 112h14l-7 16z" />
            <path class="n" d="m155.500 122.500 5 0-2.500 5.500z" />
          </g>
        }
        @case ('folder') {
          <path class="n" d="M56 44h42l9 11h77v83H56z" />
          <path class="q" d="m78 36 88-5 5 80-88 5z" />
          <path class="p" d="M74 34h88v84H74z" />
          <path class="l" d="M86 48h40v5H86zM86 60h58v5H86z" />
          <path class="b" d="M48 76h132l12 62H60z" />
          <path class="c" d="M48 76h132l1 6H49z" />
          <circle class="n" cx="166" cy="92" r="26" />
          <circle class="g" cx="166" cy="92" r="19" />
          <path class="p" d="M152 90a15 15 0 0 1 14-13v5a10 10 0 0 0-9 8z" />
          <path class="n" d="m183 114 7-7 22 23-8 8z" />
          <path class="m" d="m187 110 3-3 22 23-3 3z" />
        }
        @case ('signpost') {
          <path class="n" d="M115 22h12v122h-12z" />
          <path class="m" d="M115 22h5v122h-5z" />
          <path class="b" d="M66 34h84l16 14-16 14H66z" />
          <path class="c" d="M66 34h84l5 5H66z" />
          <path class="p" d="M80 45h46v6H80z" />
          <path class="q" d="M172 72H92L76 86l16 14h80z" />
          <path class="p" d="M172 72H92l-6 5h86z" />
          <path class="o on" stroke-width="4" d="M126 81c0-5 9-5 9 0 0 4-5 4-5 8M130 94.500v.1" />
          <path class="l" d="M98 144c2-10 8-10 10-2 2-14 10-14 11 2zM126 144c3-9 9-9 11 0z" />
        }
        @case ('plug') {
          <path class="o on" stroke-width="7" d="M20 118c26 14 34-34 62-34" />
          <path class="o on" stroke-width="7" d="M220 50c-22-14-30 34-56 34" />
          <path class="b" d="M76 64h28v40H76z" />
          <path class="c" d="M76 64h28v12H76z" />
          <path class="l" d="M104 71h14v7h-14zM104 90h14v7h-14z" />
          <path class="p" d="M104 71h14v3h-14zM104 90h14v3h-14z" />
          <path class="n" d="M140 60h28v48h-28z" />
          <path class="m" d="M140 60h28v13h-28z" />
          <path class="l" d="M134 66h6v36h-6z" />
          <path class="o ob" stroke-width="4" d="m126 50 3-11M116 52l-6-9M137 52l8-8" />
        }
        @case ('mail') {
          <path class="n" d="M58 74 120 30l62 44v64H58z" />
          <path class="p" d="M72 34h96v76H72z" />
          <path class="q" d="M161 34h7v76h-7z" />
          <path class="l" d="M84 48h44v5H84zM84 60h62v5H84z" />
          <path class="b" d="M84 74h50v14H84z" />
          <path class="c" d="M84 74h50v4H84z" />
          <path class="m" d="M58 74v64l54-36z" />
          <path class="n" d="M182 74v64l-54-36z" />
          <path class="b" d="m58 138 62-42 62 42z" />
          <path class="c" d="m58 138 62-42 6 4-55 38z" />
        }
        @case ('chairs') {
          <path class="b" d="M46 50h11l5 46h38v11H52z" />
          <path class="c" d="M46 50h5l6 51h43v-5H62l-5-46z" />
          <path class="n" d="M55 107h6l-4 37h-6zM90 107h6l4 37h-6z" />
          <path class="n" d="M194 50h-11l-5 46h-38v11h48z" />
          <path class="m" d="M183 50h5l-6 51h-42v-5h38z" />
          <path class="n" d="M185 107h-6l4 37h6zM150 107h-6l-4 37h6z" />
          <path class="p" d="M70 24h50v28H92l-9 10V52H70z" />
          <path class="q" d="M114 24h6v28H92v-5h22z" />
          <path class="l" d="M79 32h26v4H79zM79 40h18v4H79z" />
          <path class="p" d="M170 32h-38v22h20l8 9v-9h10z" />
          <path class="q" d="M164 32h6v22h-10v-5h4z" />
          <path class="l" d="M139 41h18v4h-18z" />
        }
        @case ('timer') {
          <path class="p" d="M52 44h78v94H52z" />
          <path class="q" d="M123 44h7v94H52v-7h71z" />
          <path class="l" d="M62 56h42v5H62zM62 68h32v5H62z" />
          <path class="n" d="M62 86h12v12H62zM74 86h12v12H74zM74 98h12v12H74z" />
          <path class="n" d="M138 28h22v9h-6v10h-10V37h-6z" />
          <path class="n" d="m179 52 8 8-9 9-8-8z" />
          <circle class="n" cx="149" cy="92" r="46" />
          <path class="m" d="M103 92a46 46 0 0 1 46-46v7a39 39 0 0 0-39 39z" />
          <circle class="p" cx="149" cy="92" r="36" />
          <path class="c" d="M149 92V56a36 36 0 0 1 31 54z" />
          <path class="o on" stroke-width="5" d="M149 92V67M149 92l15 9" />
          <circle class="b" cx="149" cy="92" r="5" />
        }
        @case ('calendar') {
          <path class="q" d="M66 40h116v98H66z" />
          <path class="p" d="M60 34h116v98H60z" />
          <path class="b" d="M60 34h116v24H60z" />
          <path class="c" d="M60 34h116v7H60z" />
          <path class="n" d="M80 24h8v20h-8zM148 24h8v20h-8z" />
          @for (x of [72, 92, 112, 132, 152]; track x) {
            <path
              class="q"
              [attr.d]="'M' + x + ' 68h12v12h-12zM' + x + ' 88h12v12h-12zM' + x + ' 108h12v12h-12z'"
            />
          }
          <circle class="n" cx="164" cy="114" r="27" />
          <path class="m" d="M137 114a27 27 0 0 1 27-27v5a22 22 0 0 0-22 22z" />
          <path class="o op" stroke-width="6" d="m152 115 9 9 16-20" />
        }
      }
    </svg>
  `,
})
export class ArtComponent {
  readonly name = input.required<Art>();
}

/** Pusty stan: ilustracja obok tekstu, a na telefonie nad nim. */
@Component({
  selector: 'app-empty',
  imports: [ArtComponent],
  host: { class: 'flex flex-col items-center gap-x-8 gap-y-5 py-6 sm:flex-row' },
  template: `
    <app-art class="w-52 shrink-0" [name]="art()" />
    <div class="max-w-md text-center text-pretty sm:text-left"><ng-content /></div>
  `,
})
export class EmptyStateComponent {
  readonly art = input.required<Art>();
}
