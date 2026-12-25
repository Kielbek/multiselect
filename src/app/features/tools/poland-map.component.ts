import { Component, computed, input, output } from '@angular/core';
import { COMMANDS } from './commands';
import { REGION_PATHS } from './regions';

/** Sąsiednie województwa mają różne kolory. */
const TONES: Record<string, string> = {
  blue: 'szczecin olsztyn wroclaw lodz rzeszow',
  yellow: 'poznan bialystok kielce',
  green: 'gdansk gorzow katowice radom',
  coral: 'bydgoszcz opole lublin krakow',
};
const toneOf = (id: string) =>
  `tone-${Object.keys(TONES).find((t) => TONES[t].split(' ').includes(id))}`;

/** Mapa do klikania myszą i palcem. Klawiatura i czytnik mają obok listę, więc sama mapa jest dla nich ukryta. */
@Component({
  selector: 'app-poland-map',
  template: `
    <svg viewBox="0 0 400 376" class="block h-auto w-full" aria-hidden="true">
      @for (r of regions; track r.id) {
        <path
          [attr.d]="r.d"
          class="region {{ r.tone }}"
          [class.on]="r.id === selected()"
          (click)="picked.emit(r.id)"
        />
      }
      <circle
        cx="269"
        cy="166"
        r="17"
        class="region tone-yellow"
        [class.on]="selected() === 'warszawa'"
        (click)="picked.emit('warszawa')"
      />
      @for (c of commands; track c.id) {
        <text [attr.x]="c.at[0]" [attr.y]="c.at[1]" [class.on]="c.id === labelled()">
          {{ c.city }}
        </text>
      }
    </svg>
  `,
  styles: `
    .region {
      fill: var(--t-bg);
      stroke: var(--c-page);
      stroke-width: 2;
      stroke-linejoin: round;
      cursor: pointer;
      transition: fill 0.15s;
    }
    .region:hover {
      fill: color-mix(in srgb, var(--t-mid) 45%, var(--t-bg));
    }
    .region.on {
      fill: var(--c-accent);
    }
    text {
      fill: var(--c-ink);
      font-size: 13px;
      font-weight: 600;
      text-anchor: middle;
      pointer-events: none;
    }
    text.on {
      fill: var(--c-page);
    }
  `,
  host: { class: 'block' },
})
export class PolandMapComponent {
  readonly selected = input<string | null>(null);
  readonly picked = output<string>();
  protected readonly commands = COMMANDS;
  protected readonly regions = Object.entries(REGION_PATHS).map(([id, d]) => ({
    id,
    d,
    tone: toneOf(id),
  }));
  /** Nazwa Warszawy leży pod kołem, na tle Mazowsza. */
  protected readonly labelled = computed(() => {
    const id = this.selected();
    return id === 'warszawa' ? null : id;
  });
}
