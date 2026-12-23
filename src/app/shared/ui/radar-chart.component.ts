import { Component, computed, input, signal } from '@angular/core';
import { TrainingLevel } from '../../core/logic/scoring';
import { CATEGORY_LABELS, CATEGORY_SHORT } from '../../core/models/question.model';

const R = 100;
const point = (i: number, n: number, r: number) => {
  const a = (Math.PI * 2 * i) / n - Math.PI / 2;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
};

@Component({
  selector: 'app-radar-chart',
  template: `
    <div class="relative">
      <svg
        viewBox="-165 -128 330 256"
        class="mx-auto block w-full max-w-md"
        role="img"
        [attr.aria-label]="summary()"
      >
        @for (ring of rings(); track $index) {
          <polygon [attr.points]="ring" fill="none" stroke="var(--c-line)" stroke-width="1" />
        }
        @for (a of axes(); track a.category) {
          <line
            x1="0"
            y1="0"
            [attr.x2]="a.edge.x"
            [attr.y2]="a.edge.y"
            stroke="var(--c-line)"
            stroke-width="1"
          />
          <text
            [attr.x]="a.label.x"
            [attr.y]="a.label.y"
            [attr.text-anchor]="a.anchor"
            dominant-baseline="middle"
            font-size="11"
            [attr.fill]="a.value === null ? 'var(--c-muted)' : 'var(--c-ink)'"
          >
            {{ a.name }}
          </text>
        }
        @if (shape(); as s) {
          <polygon
            [attr.points]="s"
            fill="var(--c-series)"
            fill-opacity="0.15"
            stroke="var(--c-series)"
            stroke-width="2"
            stroke-linejoin="round"
          />
        }
        @for (a of axes(); track a.category) {
          @if (a.dot; as d) {
            <circle
              [attr.cx]="d.x"
              [attr.cy]="d.y"
              r="4.5"
              fill="var(--c-series)"
              stroke="var(--c-surface)"
              stroke-width="2"
            />
            <circle
              [attr.cx]="d.x"
              [attr.cy]="d.y"
              r="16"
              fill="transparent"
              (pointerenter)="hovered.set(a.category)"
              (pointerleave)="hovered.set(null)"
            />
          }
        }
      </svg>
      @if (tip(); as t) {
        <div
          class="bg-surface border-line pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 rounded-md border px-3 py-1.5 text-sm shadow-sm"
        >
          <strong>{{ t.value }}%</strong> {{ t.full }}
        </div>
      }
    </div>
  `,
})
export class RadarChartComponent {
  readonly levels = input.required<TrainingLevel[]>();
  protected readonly hovered = signal<string | null>(null);

  protected readonly rings = computed(() => {
    const n = this.levels().length;
    return [25, 50, 75, 100].map((r) =>
      Array.from({ length: n }, (_, i) => point(i, n, r))
        .map((p) => `${p.x},${p.y}`)
        .join(' '),
    );
  });

  protected readonly axes = computed(() =>
    this.levels().map((l, i, all) => {
      const label = point(i, all.length, R + 14);
      return {
        category: l.category,
        name: CATEGORY_SHORT[l.category],
        full: CATEGORY_LABELS[l.category],
        value: l.value,
        edge: point(i, all.length, R),
        dot: l.value === null ? null : point(i, all.length, l.value),
        label,
        anchor: Math.abs(label.x) < 5 ? 'middle' : label.x > 0 ? 'start' : 'end',
      };
    }),
  );

  /** Wielokąt łączy tylko osie z danymi; przy mniej niż trzech zostają same punkty. */
  protected readonly shape = computed(() => {
    const dots = this.axes().flatMap((a) => (a.dot ? [`${a.dot.x},${a.dot.y}`] : []));
    return dots.length >= 3 ? dots.join(' ') : null;
  });

  protected readonly tip = computed(() => this.axes().find((a) => a.category === this.hovered()));
  protected readonly summary = computed(
    () =>
      'Wykres radarowy. ' +
      this.axes()
        .map((a) => `${a.full}: ${a.value === null ? 'brak danych' : a.value + '%'}`)
        .join(', '),
  );
}
