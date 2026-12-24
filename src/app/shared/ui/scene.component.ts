import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

const E = 'M0 0h10v2.4H3v2.4h6v2.4H3v2.4h7V12H0z';
const lines = (x: number, y: number, widths: number[], gap = 9) =>
  widths
    .map((w, i) => `<rect class="b" x="${x}" y="${y + i * gap}" width="${w}" height="4"/>`)
    .join('');
const grid = (on: number[], cols: number, rows: number, x: number, y: number, s: number) =>
  Array.from(
    { length: cols * rows },
    (_, i) =>
      `<rect class="${on.includes(i) ? 'a' : 'b'}" x="${x + (i % cols) * (s + 4)}" y="${y + Math.floor(i / cols) * (s + 4)}" width="${s}" height="${s}"/>`,
  ).join('');
const stand = (x: number, y: number) =>
  `<circle class="a" cx="${x}" cy="${y}" r="6"/><circle class="c" cx="${x}" cy="${y}" r="2"/>`;
/** Postać od pasa w górę. */
const bust = (x: number, y: number, tone = 'a') =>
  `<circle class="${tone}" cx="${x}" cy="${y}" r="10"/><path class="${tone}" d="M${x - 17} ${y + 36}v-10a13 13 0 0 1 13-13h8a13 13 0 0 1 13 13v10z"/>`;

/**
 * Rysunki 160 na 120. Klasy: `a` granat, `b` kolor działu, `c` papier, `l` gruba linia,
 * `m` linia średnia, `d` linia przerywana, `t` napis (znika na miniaturze).
 */
const SCENES = {
  droga: `<path class="m" d="M20 94c34 0 20-50 52-50s18 34 40 34"/>${[
    [20, 94],
    [49, 66],
    [74, 44],
    [94, 66],
  ]
    .map(([x, y]) => `<circle class="b" cx="${x}" cy="${y}" r="8"/>`)
    .join('')}<circle class="a" cx="124" cy="62" r="24"/><path class="w" d="m113 62 8 8 15-16"/>`,
  test: `<rect class="a" x="26" y="14" width="108" height="74" rx="6"/><path class="c" d="M33 21h94v60H33z"/><path class="a" d="M70 88h20l4 14H66z"/>${lines(42, 30, [58, 44])}${[
    0, 1, 2, 3, 4,
  ]
    .map((i) => `<circle class="${i === 3 ? 'a' : 'b'}" cx="${47 + i * 16}" cy="64" r="6"/>`)
    .join('')}`,
  list: `<path class="c" d="M34 14h66v92H34z"/>${lines(44, 26, [40, 46, 30, 44, 24], 12)}<circle class="a" cx="106" cy="82" r="24"/><path class="w" d="M106 68v14l9 7"/>`,
  bieg: `<path class="m" d="M18 106h124"/><circle class="a" cx="95" cy="22" r="10"/><path class="l" d="M88 42 77 69M86 45l15 11 12-8M83 46l-17 3-6 13M77 69l18 9-5 20M77 69 65 86l-20 1"/>`,
  wiedza: `<path class="c" d="M38 12h84v96H38z"/>${lines(48, 22, [62, 40])}${[0, 1, 2]
    .map(
      (i) =>
        `<circle class="${i === 1 ? 'a' : 'b'}" cx="55" cy="${54 + i * 19}" r="7"/><rect class="b" x="70" y="${52 + i * 19}" width="${[40, 34, 42][i]}" height="4"/>`,
    )
    .join('')}<path class="w s" d="m51 73 3 3 6-6"/>`,
  psycholog: `<path class="a" d="M20 18h78v46H52L38 78V64H20z"/><path class="c" d="M142 50v42h-18v14l-14-14H70V72h36V50z"/><path class="w" d="M34 34h50M34 47h32"/>${lines(82, 78, [44])}`,
  zarobki: `<rect class="b" x="34" y="24" width="104" height="54" rx="4"/><rect class="a" x="22" y="38" width="104" height="54" rx="4"/><circle class="c" cx="74" cy="65" r="14"/><path class="a" d="M67 62h14v6H67z"/><path class="w s" d="M32 48v6M32 76v6M116 48v6M116 76v6"/>`,
  plan: `<path class="c" d="M26 20h108v88H26z"/><path class="a" d="M26 14h108v20H26z"/><path class="w s" d="M46 10v12M114 10v12"/>${grid([0, 1, 3, 8, 13, 17], 6, 3, 35, 43, 11.6)}`,
  matryca: `${[0, 1, 2, 3, 4, 5, 6, 7, 8]
    .map((i) => {
      const x = 36 + (i % 3) * 31;
      const y = 14 + Math.floor(i / 3) * 31;
      const shape = [
        `<circle cx="13" cy="13" r="8"`,
        `<path d="M6 6h14v14H6z"`,
        `<path d="m13 5 9 15H4z"`,
      ][((i % 3) + Math.floor(i / 3)) % 3];
      if (i === 8)
        return `<rect class="a" x="${x}" y="${y}" width="26" height="26"/><path class="w s" d="M${x + 13} ${y + 7}v12M${x + 7} ${y + 13}h12"/>`;
      return `<rect class="c" x="${x}" y="${y}" width="26" height="26"/><g transform="translate(${x} ${y})" class="${Math.floor(i / 3) % 2 ? 'b' : 'a'}">${shape}/></g>`;
    })
    .join('')}`,
  slowa: `<path class="c" d="M18 24h48v26H18zM94 24h48v26H94zM18 70h48v26H18z"/><path class="a" d="M94 70h48v26H94z"/>${lines(26, 35, [32])}${lines(102, 35, [32])}${lines(26, 81, [32])}<path class="w" d="M103 83h30"/><path class="m" d="M73 33h14M73 41h14M73 79h14M73 87h14M85 72 75 94"/>`,
  ponownie: `<path class="l" d="M112 32a42 42 0 1 0 10 28"/><path class="a" d="M100 38h26V12z"/><path class="c" d="M60 44h40v36H60z"/><path class="a" d="M60 40h40v10H60z"/>${lines(68, 57, [24, 16])}`,
  dokumenty: `<path class="c" d="M48 12h64v60H48z"/>${lines(57, 21, [44, 34, 40])}<path class="b" d="M24 34h36l8 10h68v62H24z"/><path class="a" d="M24 54h112v52H24z"/><path class="w" d="M66 80h28"/>`,
  rozmowa: `${bust(38, 34, 'b')}${bust(76, 34, 'b')}${bust(124, 34)}<path class="a" d="M14 74h132v8H14z"/><path class="m" d="M30 82v24M130 82v24"/><path class="c" d="M48 68h20v6H48z"/>`,
  lekarz: `<path class="c" d="M44 8h72v104H44z"/><g class="a"><path d="${E}" transform="translate(66.5 16) scale(2.7)"/><path d="${E}" transform="translate(55 57) scale(1.6)"/><path d="${E}" transform="translate(89 57) scale(1.6)"/></g><g class="b">${[
    56, 74, 92,
  ]
    .map((x) => `<path d="${E}" transform="translate(${x} 86)"/>`)
    .join('')}</g>`,
  wariograf: `<path class="c" d="M16 20h128v80H16z"/><path class="n" d="M16 40h20l5-9 6 18 6-14 5 5h28l5-12 7 22 6-16 5 6h35"/><path class="n e" d="M16 62c10-10 16 10 26 0s16 10 26 0 14-16 26 0 16 10 26 0 14 6 24 0"/><path class="n" d="M16 84h44l5-7 5 14 5-7h69"/><path class="d" d="M88 14v92"/>`,
  stopnie: `${[0, 1, 2, 3, 4, 5]
    .map(
      (i) =>
        `<rect class="${i === 5 ? 'a' : i % 2 ? 'c' : 'b'}" x="${20 + i * 20}" y="${92 - i * 12}" width="20" height="${14 + i * 12}"/>`,
    )
    .join(
      '',
    )}<circle class="a" cx="70" cy="30" r="7"/><path class="n k" d="M69 41v14M69 55l-7 11M69 55l9 1v10M69 43l11 5"/>`,
  dowod: `<rect class="c" x="18" y="22" width="124" height="78" rx="6"/><path class="a" d="M24 22h112a6 6 0 0 1 6 6v8H18v-8a6 6 0 0 1 6-6z"/><path class="b" d="M28 46h34v42H28z"/><circle class="a" cx="45" cy="60" r="8"/><path class="a" d="M31 88v-5a10 10 0 0 1 10-10h8a10 10 0 0 1 10 10v5z"/>${lines(74, 48, [54, 40, 48, 26], 11)}`,
  kajdanki: `<circle class="l" cx="48" cy="66" r="24"/><circle class="l" cx="112" cy="66" r="24"/><path class="a" d="M36 34h24v14H36zM100 34h24v14h-24z"/><path class="m" d="M60 36c8-14 32-14 40 0"/><circle class="c" cx="48" cy="41" r="2.5"/><circle class="c" cx="112" cy="41" r="2.5"/>`,
  szkola: `<path class="a" d="M80 12 140 40H20z"/><path class="c" d="M28 44h104v48H28z"/><g class="a"><path d="M34 44h10v48H34zM56 44h10v48H56zM94 44h10v48H94zM116 44h10v48h-10z"/></g><path class="b" d="M72 58h16v34H72zM18 92h124v7H18z"/><path class="a" d="M12 99h136v8H12z"/>`,
  zmiany: `<circle class="c" cx="80" cy="60" r="46"/><path class="a" d="M80 14a46 46 0 0 1 0 92z"/><circle class="b" cx="56" cy="60" r="9"/><path class="n e k" d="M56 42v-4M56 82v-4M38 60h-4M43 47l-3-3M43 73l-3 3"/><path class="c" d="M110 72a15 15 0 1 1-6-26 13 13 0 0 0 6 26z"/>`,
  lata: `<circle class="q" cx="80" cy="60" r="42"/><path class="l" d="M80 18a42 42 0 1 1-36.4 21"/><text class="x" x="80" y="72" text-anchor="middle" font-size="34">25</text>`,
  drzwi: `<path class="b" d="M74 10h62v98H74z"/><path class="c" d="M82 18h46v90H82z"/><path class="a" d="M82 18l30 10v88l-30-8z"/><circle class="c" cx="105" cy="68" r="3"/><path class="l" d="M16 66h34"/><path class="a" d="M46 48l24 18-24 18z"/>`,
  wykroczenia: `<path class="c" d="M26 14h72v92H26z"/><path class="a" d="M26 14h72v16H26z"/>${lines(36, 42, [50, 38, 46], 12)}<circle class="a" cx="106" cy="80" r="26"/><path class="w" d="M106 66v16M106 92v1"/>`,
  hierarchia: `<path class="m" d="M80 38v16M40 70V54h80v16M40 86v10M120 86v10"/><path class="a" d="M62 18h36v20H62z"/><path class="b" d="M22 66h36v20H22zM102 66h36v20h-36z"/><path class="b" d="M28 96h24v12H28zM108 96h24v12h-24z"/>`,
  prawoJazdy: `<rect class="c" x="22" y="28" width="98" height="64" rx="6"/><path class="a" d="M22 34a6 6 0 0 1 6-6h86a6 6 0 0 1 6 6v8H22z"/><circle class="b" cx="44" cy="58" r="8"/><path class="b" d="M30 82v-4a10 10 0 0 1 10-10h8a10 10 0 0 1 10 10v4z"/>${lines(68, 54, [40, 30, 36])}<circle class="a" cx="122" cy="86" r="22"/><path class="w" d="M111 86h22"/>`,
  pytania: `<path class="b" d="M34 14h74v80H34z"/><path class="c" d="M46 26h74v80H46z"/>${lines(56, 38, [50, 34], 10)}${lines(70, 66, [38, 30], 18)}<circle class="b" cx="60" cy="68" r="5"/><circle class="a" cx="60" cy="86" r="5"/><circle class="a" cx="122" cy="30" r="18"/><path class="w" d="M116 26a6 6 0 1 1 8 6c-2 1-2 2-2 4M122 41v.5"/>`,
  etyka: `<path class="l" d="M80 22v76"/><path class="m" d="M36 34h88M56 104h48"/><circle class="a" cx="80" cy="20" r="8"/><path class="n" d="M36 34 20 70M36 34l16 36M124 34l-16 36M124 34l16 36"/><path class="b" d="M16 70h40a20 16 0 0 1-40 0zM104 70h40a20 16 0 0 1-40 0z"/>`,
  kontrolaDrogowa: `<path class="b" d="M10 92h140v10H10z"/><path class="a" d="M14 66l14-4 12-20h40l16 20 12 4v20H14z"/><path class="c" d="M44 48h13v14H36zM62 48h15l11 14H62z"/><circle class="a" cx="36" cy="88" r="10"/><circle class="c" cx="36" cy="88" r="4"/><circle class="a" cx="88" cy="88" r="10"/><circle class="c" cx="88" cy="88" r="4"/><path class="l" d="M132 46v44"/><circle class="a" cx="132" cy="32" r="18"/><circle class="c" cx="132" cy="32" r="11"/>`,
  cyber: `<rect class="a" x="32" y="18" width="96" height="66" rx="5"/><path class="c" d="M39 25h82v52H39z"/><path class="a" d="M18 88h124l-8 12H26z"/><path class="n" d="m48 36 9 8-9 8M62 54h14"/><path class="n e" d="M90 48v-6a9 9 0 0 1 18 0v6"/><path class="b" d="M85 48h28v20H85z"/>`,
  siec: `<path class="n e" d="M30 30 66 52M66 52 34 88M66 52l40-26M66 52l26 22"/><g class="b"><circle cx="30" cy="30" r="9"/><circle cx="34" cy="88" r="9"/><circle cx="106" cy="26" r="9"/></g><circle class="c" cx="84" cy="62" r="30"/><circle class="l" cx="84" cy="62" r="30"/><path class="l" d="m107 85 22 22"/>${`<circle class="a" cx="84" cy="54" r="7"/><path class="a" d="M71 77v-4a9 9 0 0 1 9-9h8a9 9 0 0 1 9 9v4z"/>`}`,
  kontrola: `<path class="c" d="M28 14h64v88H28z"/><path class="b" d="M40 24h40v30H40z"/><circle class="a" cx="60" cy="35" r="6"/><path class="a" d="M49 54v-3a7 7 0 0 1 7-7h8a7 7 0 0 1 7 7v3z"/>${lines(40, 64, [38, 28, 34])}<circle class="c" cx="104" cy="70" r="20"/><circle class="l" cx="104" cy="70" r="20"/><path class="l" d="m119 86 17 18"/><path class="n" d="m95 70 6 6 11-12"/>`,
  lina: `<path class="b" d="M96 16h50v92H96z"/><path class="c" d="M106 28h12v14h-12zM126 28h12v14h-12zM106 54h12v14h-12zM126 54h12v14h-12zM106 80h12v14h-12zM126 80h12v14h-12z"/><path class="a" d="M74 8h72v8H74z"/><path class="n" d="M58 12h16M58 12v96"/><circle class="a" cx="60" cy="42" r="8"/><path class="n k" d="M58 54 50 74M58 56l8-6-8-12M50 74l20 0 24 4M50 74l18 14 26 2"/>`,
  granica: `<path class="b" d="M10 86c30-16 50-4 72-10s44-14 68-4v36H10z"/><path class="c" d="M66 14h28v84H66z"/><path class="a" d="M66 14h28v12H66zM66 40l28-8v14l-28 8zM66 68l28-8v14l-28 8zM66 96l28-8v10H66z"/><path class="a" d="M56 98h48v8H56z"/>`,
  rzut: `<path class="m" d="M14 106h132"/><path class="d" d="M62 14c34-8 66 26 74 76"/><circle class="b" cx="136" cy="95" r="8"/><circle class="a" cx="58" cy="35" r="10"/><path class="l" d="M56 54 53 77M57 55 42 44l2-16M53 77l-10 24M53 77l14 24"/><circle class="b" cx="42" cy="15" r="10"/><path class="m" d="M78 98v14"/>`,
  siady: `<path class="b" d="M14 96h132v8H14z"/><path class="m" d="M124 20v76M142 20v76M124 32h18M124 48h18M124 64h18M124 80h18"/><circle class="a" cx="47" cy="42" r="10"/><path class="l" d="M71 88 54 60M54 62l17-8-13-14M71 88l24-26 18 27h12"/><path class="d" d="M20 82c-2-18 4-34 14-44"/>`,
  zmiana: `<path class="n e" d="M34 88V36c0-22 22-22 28-6 6 18 10 44 18 44s12-26 18-44c6-16 28-16 28 6v50c0 22-22 22-28 6-6-18-10-46-18-46S68 74 62 92c-6 16-28 16-28-6z"/><path class="a" d="m34 54 6 11H28zM126 68l6-11h-12z"/><path class="n k" d="M16 88h22"/>${stand(46, 86)}${stand(46, 34)}${stand(114, 34)}${stand(114, 86)}${stand(80, 60)}<g class="t"><text x="46" y="51">B</text><text x="114" y="51">C</text><text x="46" y="75">A</text><text x="114" y="75">D</text><text x="93" y="63">E</text><text x="80" y="20">5 m</text><text x="145" y="63">3 m</text><text x="15" y="83">start</text></g>`,
  stojaki: `<path class="d" d="M34 18v84M126 18v84"/><path class="n e" d="M34 42h92a18 18 0 0 1 0 36H34a18 18 0 0 1 0-36z"/><path class="a" d="m86 42-11 6V36zM74 78l11-6v12z"/>${stand(34, 60)}${stand(126, 60)}<g class="t"><text x="80" y="63">10 m</text></g>`,
};
export type Scene = keyof typeof SCENES;

/** Kolory działów są w styles.css (`tone-…`). Każdy rysunek ma jeden. */
export type Tone = 'blue' | 'yellow' | 'green' | 'coral';
const TONES: Record<Tone, string> = {
  blue: 'wiedza pytania dowod kajdanki wykroczenia prawoJazdy szkola cyber droga granica stopnie',
  yellow: 'dokumenty zarobki rozmowa plan lata kontrola list drzwi kontrolaDrogowa',
  green: 'bieg rzut siady zmiana stojaki lekarz ponownie zmiany hierarchia lina matryca',
  coral: 'test psycholog wariograf slowa siec etyka',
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
  /** Rysunki są stałe i napisane w tym pliku, więc można im ufać. */
  protected readonly body = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      `<svg viewBox="0 0 160 120" class="scene" aria-hidden="true">${SCENES[this.name()]}</svg>`,
    ),
  );
}
