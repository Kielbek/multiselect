import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SCENES } from './scenes';

export type Scene = keyof typeof SCENES;

/** Kolory działów są w styles.css (`tone-…`). Każdy rysunek ma jeden. */
export type Tone = 'blue' | 'yellow' | 'green' | 'coral';
const TONES: Record<Tone, string> = {
  blue: 'wiedza pytania dowod kajdanki wykroczenia prawoJazdy szkola cyber droga granica stopnie studia bron kontrakt warszawa lodz gdansk rzeszow gorzow sciezki tarcza',
  yellow:
    'dokumenty zarobki rozmowa plan lata kontrola list drzwi kontrolaDrogowa punkty terminy ranking krakow szczecin bialystok kielce sledztwo dzielnica',
  green:
    'bieg rzut siady zmiana stojaki lekarz ponownie zmiany hierarchia lina matryca mieszkanie wymagania poznan wroclaw lublin radom pies',
  coral:
    'test psycholog wariograf slowa siec etyka konstytucja logika zwolnienie dodatki katowice bydgoszcz opole olsztyn motocykl walizka',
};
const TONE_OF = Object.fromEntries(
  Object.entries(TONES).flatMap(([tone, names]) => names.split(' ').map((n) => [n, tone])),
) as Record<Scene, Tone>;

/** Rysunek z zestawu. Bez `alt` jest ozdobą i czytnik ekranu go pomija. */
@Component({
  selector: 'app-scene',
  // Cały znacznik svg jako tekst, bo przy budowaniu stron serwer nie wypełni samego środka svg.
  host: {
    class: 'block',
    '[class]': "'tone-' + tone()",
    '[class.scene-small]': 'small()',
    '[attr.role]': "alt() ? 'img' : null",
    '[attr.aria-label]': 'alt() || null',
    '[attr.aria-hidden]': 'alt() ? null : true',
    '[innerHTML]': 'body()',
  },
  template: '',
})
export class SceneComponent {
  readonly name = input.required<Scene>();
  readonly alt = input('');
  readonly small = input(false);
  protected readonly tone = computed(() => TONE_OF[this.name()]);
  private readonly sanitizer = inject(DomSanitizer);
  /** Rysunki są stałe i napisane w scenes.ts, więc można im ufać. */
  protected readonly body = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      `<svg viewBox="0 0 160 120" class="scene" aria-hidden="true">${SCENES[this.name()]}</svg>`,
    ),
  );
}
