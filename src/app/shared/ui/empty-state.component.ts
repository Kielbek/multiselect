import { Component, computed, input } from '@angular/core';

const SQUARE = 'M13 13h30v30H13z';
const DOT = 'M28 14a14 14 0 1 0 0 28 14 14 0 0 0 0-28z';
const RIBBON = 'M17 11h22v34L28 35 17 45z';
const TICK = 'm15 29 9 9 17-21';
const CROSS = 'm17 17 22 22M39 17 17 39';
const ARROW = 'M28 11 42 27h-9v18H23V27h-9z';
const RING = 'M28 12a16 16 0 1 0 0 32 16 16 0 0 0 0-32z';

/** Kratka ciągu: `o` obrys, `g` szare wypełnienie, `s` pełne, `t` gruba linia. */
type Cell = [style: 'o' | 'g' | 's' | 't', d: string, turn?: number][];

/**
 * Obrazki są ułożone jak zadania w teście: ciąg czterech pól, a ostatnie pole to odpowiedź.
 * Dzięki temu puste ekrany mówią tym samym językiem co pytania.
 */
const ART = {
  cards: [[['o', RIBBON]], [['g', RIBBON]], [['s', RIBBON]], [['t', 'M28 15v26M15 28h26']]],
  sheet: [[['o', SQUARE]], [['g', SQUARE]], [['s', SQUARE]], [['t', TICK]]],
  folder: [
    [
      ['o', SQUARE],
      ['t', 'M20 22h16M20 28h16M20 34h16'],
    ],
    [
      ['o', SQUARE],
      ['t', 'M20 22h16M20 28h16'],
    ],
    [
      ['o', SQUARE],
      ['t', 'M20 22h16'],
    ],
    [['o', SQUARE]],
  ],
  signpost: [[['o', ARROW]], [['g', ARROW, 90]], [['s', ARROW, 180]], [['t', CROSS]]],
  plug: [
    [['t', 'M0 28h56']],
    [
      ['t', 'M0 28h56'],
      ['s', DOT],
    ],
    [['t', 'M0 28h20']],
    [['t', CROSS]],
  ],
  mail: [
    [['o', 'M9 16h38v24H9z']],
    [['g', 'M9 16h38v24H9z']],
    [
      ['o', 'M9 16h38v24H9z'],
      ['o', 'm9 16 19 14 19-14'],
    ],
    [
      ['s', 'M9 14h38L28 28z'],
      ['s', 'M9 19v23h38V19L28 33z'],
    ],
  ],
  chairs: [
    [['o', 'M11 13h34v22H27l-9 9v-9h-7z']],
    [['s', 'M45 13H11v22h18l9 9v-9h7z']],
    [['g', 'M11 13h34v22H27l-9 9v-9h-7z']],
    [['s', 'M45 13H11v22h18l9 9v-9h7z']],
  ],
  timer: [
    [
      ['o', RING],
      ['s', 'M28 28V12a16 16 0 0 1 16 16z'],
    ],
    [
      ['o', RING],
      ['s', 'M28 28V12a16 16 0 0 1 0 32z'],
    ],
    [
      ['o', RING],
      ['s', 'M28 28V12a16 16 0 1 1-16 16z'],
    ],
    [['s', RING]],
  ],
  calendar: [[['t', TICK]], [['t', TICK]], [['t', TICK]], [['s', DOT]]],
} satisfies Record<string, Cell[]>;
export type Art = keyof typeof ART;

@Component({
  selector: 'app-art',
  host: { class: 'block' },
  template: `
    <svg viewBox="0 0 236 58" class="block h-auto w-full" fill="none" aria-hidden="true">
      @for (cell of cells(); track $index) {
        <g [attr.transform]="'translate(' + (1 + $index * 59.3) + ' 1)'">
          <rect
            width="56"
            height="56"
            [attr.class]="$last ? 'fill-primary stroke-primary' : 'stroke-control'"
          />
          <g
            stroke-width="2.5"
            stroke-linejoin="round"
            [attr.class]="$last ? 'fill-primary-ink stroke-primary-ink' : 'fill-ink stroke-ink'"
          >
            @for (s of cell; track $index) {
              <path
                [attr.d]="s[1]"
                [attr.transform]="s[2] ? 'rotate(' + s[2] + ' 28 28)' : null"
                [attr.fill-opacity]="s[0] === 's' ? 1 : s[0] === 'g' ? 0.35 : 0"
                [attr.stroke-width]="s[0] === 't' ? 4 : null"
              />
            }
          </g>
        </g>
      }
    </svg>
  `,
})
export class ArtComponent {
  readonly name = input.required<Art>();
  protected readonly cells = computed((): Cell[] => ART[this.name()]);
}

/** Pusty stan: ciąg figur nad tekstem i przyciskami. */
@Component({
  selector: 'app-empty',
  imports: [ArtComponent],
  host: { class: 'block py-6' },
  template: `
    <app-art class="w-59" [name]="art()" />
    <div class="mt-5 max-w-lg text-pretty"><ng-content /></div>
  `,
})
export class EmptyStateComponent {
  readonly art = input.required<Art>();
}
