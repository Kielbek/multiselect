import { Component, computed, input } from '@angular/core';
import { Figure, FigureCell, FigureShape, ShapeKind } from '../../core/models/question.model';

const SIDES: Partial<Record<ShapeKind, number>> = {
  triangle: 3,
  square: 4,
  pentagon: 5,
  hexagon: 6,
};

/** Wierzchołki kształtu o promieniu 1, przed obrotem. */
function outline(kind: ShapeKind): [number, number][] {
  const n = SIDES[kind];
  if (n) {
    const start = kind === 'square' ? -Math.PI / 4 : -Math.PI / 2;
    return Array.from({ length: n }, (_, i) => {
      const a = start + (i * 2 * Math.PI) / n;
      return [Math.cos(a), Math.sin(a)];
    });
  }
  if (kind === 'star')
    return Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.42 : 1;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
  if (kind === 'cross') {
    const t = 0.33;
    return [
      [-t, -1],
      [t, -1],
      [t, -t],
      [1, -t],
      [1, t],
      [t, t],
      [t, 1],
      [-t, 1],
      [-t, t],
      [-1, t],
      [-1, -t],
      [-t, -t],
    ];
  }
  return [
    [0, -1],
    [0.7, -0.15],
    [0.25, -0.15],
    [0.25, 1],
    [-0.25, 1],
    [-0.25, -0.15],
    [-0.7, -0.15],
  ]; // strzałka w górę
}

const OPACITY = { none: 0, gray: 0.35, solid: 1 };

function draw(s: FigureShape) {
  const cols = (s.blocks ?? []).map((b) => b[0]);
  const rows = (s.blocks ?? []).map((b) => b[1]);
  // Figura z kwadratów stoi na środku pola, także gdy nie zajmuje całej siatki.
  const midX = (Math.min(...cols) + Math.max(...cols) + 1) / 2;
  const midY = (Math.min(...rows) + Math.max(...rows) + 1) / 2;
  const x = s.x ?? 50;
  const y = s.y ?? 50;
  const r = s.size ?? 30;
  return {
    kind: s.kind,
    x,
    y,
    r,
    x2: s.x2,
    y2: s.y2,
    opacity: OPACITY[s.fill ?? 'none'],
    turn: `rotate(${s.rotate ?? 0} ${x} ${y})`,
    points: ['circle', 'line', 'blocks'].includes(s.kind)
      ? ''
      : outline(s.kind)
          .map(([px, py]) => `${(x + px * r).toFixed(1)},${(y + py * r).toFixed(1)}`)
          .join(' '),
    rects: (s.blocks ?? []).map(([c, row]) => ({
      x: x + ((c - midX) * 2 * r) / 3,
      y: y + ((row - midY) * 2 * r) / 3,
      w: (2 * r) / 3,
    })),
  };
}

@Component({
  selector: 'app-figure-cell',
  host: { class: 'block' },
  template: `
    <svg
      viewBox="0 0 100 100"
      class="block h-full w-full"
      fill="currentColor"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linejoin="round"
      stroke-linecap="round"
      aria-hidden="true"
    >
      @for (s of shapes(); track $index) {
        <g [attr.transform]="s.turn">
          @switch (s.kind) {
            @case ('circle') {
              <circle
                [attr.cx]="s.x"
                [attr.cy]="s.y"
                [attr.r]="s.r"
                [attr.fill-opacity]="s.opacity"
              />
            }
            @case ('line') {
              <line
                [attr.x1]="s.x"
                [attr.y1]="s.y"
                [attr.x2]="s.x2"
                [attr.y2]="s.y2"
                stroke-width="4"
              />
            }
            @case ('blocks') {
              @for (b of s.rects; track $index) {
                <rect
                  [attr.x]="b.x"
                  [attr.y]="b.y"
                  [attr.width]="b.w"
                  [attr.height]="b.w"
                  [attr.fill-opacity]="s.opacity"
                />
              }
            }
            @default {
              <polygon [attr.points]="s.points" [attr.fill-opacity]="s.opacity" />
            }
          }
        </g>
      }
    </svg>
  `,
})
export class FigureCellComponent {
  readonly cell = input.required<FigureCell>();
  protected readonly shapes = computed(() => this.cell().map(draw));
}

@Component({
  selector: 'app-figure',
  imports: [FigureCellComponent],
  host: { class: 'block', role: 'img', '[attr.aria-label]': 'label()' },
  template: `
    <div [class]="grid()">
      @for (c of figure().cells; track $index) {
        @if (figure().layout === 'analogy' && $index === 2) {
          <span class="text-muted self-center px-1 text-sm">tak jak</span>
        }
        <div class="border-control bg-surface aspect-square w-full max-w-28 rounded-md border">
          @if (c) {
            <app-figure-cell [cell]="c" />
          } @else {
            <span class="grid h-full place-items-center text-3xl font-semibold">?</span>
          }
        </div>
      }
    </div>
  `,
})
export class FigureComponent {
  readonly figure = input.required<Figure>();
  protected readonly grid = computed(() => {
    const { layout, cells } = this.figure();
    if (layout === 'matrix') return 'grid w-full max-w-72 grid-cols-3 gap-1.5';
    if (layout === 'single') return 'w-28';
    if (layout === 'analogy')
      return 'grid w-full max-w-lg grid-cols-[1fr_1fr_auto_1fr_1fr] gap-1.5';
    return `grid w-full max-w-xl gap-1.5 ${cells.length > 5 ? 'grid-cols-4 sm:grid-cols-7' : 'grid-cols-5'}`;
  });
  protected readonly label = computed(
    () =>
      ({
        matrix: 'Matryca 3 na 3 z jednym brakującym polem',
        series: 'Ciąg figur z jednym brakującym polem',
        analogy: 'Dwie pary figur, w drugiej brakuje jednej',
        single: 'Figura wzorcowa',
      })[this.figure().layout],
  );
}
