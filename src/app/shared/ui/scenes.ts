/**
 * Ilustracje 160 na 120 w jednym stylu: płaskie kolory, podłoże na y = 98, delikatny cień z prawej.
 * Kolor działu przychodzi ze zmiennych `--i-…` (styles.css, `.scene`). Podłoże i tło wychodzą poza
 * kadr, więc na szerokim polu rysunek nie kończy się nagle. Klasa `t` to napis ukryty na miniaturze.
 */
const INK = '#14243a';
const WHITE = '#fff';
const PAPER = '#dfe8f2';
const STEEL = '#8b9db3';
const NAVY = '#27477c';
const RED = '#d8502d';
const GOLD = '#ffc93c';
const BLUE = '#2f78cf';
const GREEN = '#2c9160';
const MID = 'var(--i-mid)';
const DARK = 'var(--i-dark)';
const LIGHT = 'var(--i-light)';
const FLOOR = 'var(--i-floor)';
const SKIN = '#f2b896';
const TAN = '#b9734c';
const HAIR = '#3a2a25';
const BLOND = '#c98a3c';

const p = (d: string, fill: string) => `<path fill="${fill}" d="${d}"/>`;
const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0) =>
  `<rect fill="${fill}" x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''}/>`;
const c = (x: number, y: number, radius: number, fill: string) =>
  `<circle fill="${fill}" cx="${x}" cy="${y}" r="${radius}"/>`;
const l = (d: string, stroke: string, width: number, dash = '') =>
  `<path fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''} d="${d}"/>`;
/** Cień na przedmiocie i na podłodze. */
const shade = (d: string) => `<path fill="${INK}" fill-opacity=".13" d="${d}"/>`;
const cast = (x: number, w: number, y = 100) =>
  `<ellipse fill="${INK}" fill-opacity=".16" cx="${x}" cy="${y}" rx="${w}" ry="3.5"/>`;
const at = (x: number, y: number, body: string, scale = 1, turn = 0) =>
  `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${scale === 1 ? '' : ` scale(${scale})`}">${body}</g>`;
const txt = (x: number, y: number, size: number, value: string, fill = INK) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${fill}">${value}</text>`;

const sun = c(80, 58, 54, LIGHT);
const floor = p('M-600 98h1360v300H-600z', FLOOR);
const room = sun + floor;
/** Blat przez całą szerokość pola. */
const desk = (y: number) =>
  r(-600, y, 1360, 300, NAVY) + r(-600, y, 1360, 5, WHITE) + shade(`M-600 ${y + 5}h1360v3H-600z`);
const lines = (x: number, y: number, widths: number[], gap = 8, fill = '#b9c8d8') =>
  widths.map((w, i) => r(x, y + i * gap, w, 3, fill, 1.5)).join('');
const tick = (x: number, y: number, s = 1, color = WHITE) =>
  at(x, y, l('M-5 0-1 4 6-4', color, 2.8), s);

type Hair = 'short' | 'long' | 'bun' | 'bald';
interface Look {
  skin?: string;
  hair?: string;
  cut?: Hair;
  top?: string;
  /** Koszula pod marynarką. */
  shirt?: string;
  tie?: string;
}
const head = ({ skin = SKIN, hair = HAIR, cut = 'short' }: Look) =>
  (cut === 'long' ? p('M-11.500 0c0-19 23-19 23 0v15h-23z', hair) : '') +
  (cut === 'bun' ? c(0, -14.5, 5, hair) : '') +
  r(-4, 6, 8, 14, skin) +
  shade('M-4 9.500c3 2.500 5 2.500 8 0v4c-3 1.500-5 1.500-8 0z') +
  `<ellipse fill="${skin}" rx="9" ry="10.500"/>` +
  (cut === 'bald'
    ? ''
    : p(
        cut === 'short'
          ? 'M-9.800 0c-1.500-9 3-13.500 10.300-13.500S11.500-9 9.800 0C9-4 7.500-6 5.500-7-1-5.500-5-6-7-7-8.800-5.500-9.300-3-9.800 0z'
          : 'M-10 1c-1-10 3-14.500 10-14.500S11-9 10 1C8-5 4-8 1-8.500-3-6-8-4-10 1z',
        hair,
      ));
/** Popiersie: (x, y) to środek głowy, dół jest 46 niżej. */
const bust = (x: number, y: number, look: Look = {}, s = 1) =>
  at(
    x,
    y,
    p('M-21 46V34a16 16 0 0 1 16-16H5a16 16 0 0 1 16 16v12z', look.top ?? NAVY) +
      shade('M10 46V20c7 1.500 11 7 11 14v12z') +
      (look.shirt ? p('M-7 18 0 34l7-16z', look.shirt) : '') +
      (look.tie ? p('m-2 21 2-2 2 2 1.500 10-3.500 5-3.500-5z', look.tie) : '') +
      head(look),
    s,
  );
/** Cała postać z przodu: (x, y) to podłoga między stopami, wysokość około 70. */
const person = (x: number, y: number, look: Look & { legs?: string; arms?: string }, s = 1) =>
  at(
    x,
    y,
    l('M-4-28-5-4', look.legs ?? INK, 7) +
      l('M4-28 5-4', look.legs ?? INK, 7) +
      r(-10, -3.5, 8, 4, INK, 2) +
      r(2, -3.5, 8, 4, INK, 2) +
      l(look.arms ?? 'M-9-46-12-28M9-46l3 18', look.top ?? NAVY, 5) +
      p('M-10-27v-18a7 7 0 0 1 7-7h6a7 7 0 0 1 7 7v18z', look.top ?? NAVY) +
      shade('M4-27v-25c4 0 6 3 6 7v18z') +
      at(0, -61, head(look), 0.62),
    s,
  );
const plant = (x: number, y: number, s = 1) =>
  at(
    x,
    y,
    p('M0-10C-14-14-13-26-12-30-4-28 0-22 0-10zM0-10C14-16 13-30 11-35 3-31-1-24 0-10z', GREEN) +
      p('M0-9C-5-20-3-32 1-38 6-31 6-20 0-9z', '#4fb584') +
      p('M-7-12H7L5 0H-5z', WHITE) +
      shade('M1-12h6L5 0H1z'),
    s,
  );
const tree = (x: number, y: number, s = 1) =>
  at(
    x,
    y,
    r(-1.5, -14, 3, 14, HAIR) + c(0, -23, 12, GREEN) + shade('M2-34.800a12 12 0 0 1 0 23.600z'),
    s,
  );
const pencil = (x: number, y: number, turn: number, s = 1) =>
  at(
    x,
    y,
    p('M-3.500-40h7V-8h-7z', GOLD) +
      shade('M1-40h2.500V-8H1z') +
      r(-3.5, -45, 7, 6, RED, 1.5) +
      p('M-3.500-8h7L0 0z', SKIN) +
      p('M-1.300-3h2.600L0 0z', INK),
    s,
    turn,
  );
const sheet = (x: number, y: number, w: number, h: number) =>
  r(x, y, w, h, WHITE, 2) + p(`M${x + w - 11} ${y + h}v-11h11z`, PAPER);
const photo = (x: number, y: number, w: number, look: Look) =>
  r(x, y, w, w * 1.2, '#c9d8e8', 1.5) +
  at(
    x + w / 2,
    y + w * 0.48,
    p('M-14 22V20a12 12 0 0 1 12-12h4a12 12 0 0 1 12 12v2z', look.top ?? NAVY) + head(look),
    w / 30,
  );
const avatar = (x: number, y: number, radius: number, look: Look) => {
  const s = radius / 24;
  return (
    c(x, y, radius + 2, WHITE) +
    c(x, y, radius, PAPER) +
    at(
      x,
      y - radius * 0.18,
      p(
        'M-17.500 20.500A16 16 0 0 1-5 14H5a16 16 0 0 1 12.500 6.500A24 24 0 0 1-17.500 20.500z',
        look.top ?? NAVY,
      ) + head(look),
      s,
    )
  );
};
const magnifier = (x: number, y: number, radius: number, inside = '') =>
  l(`M${x + radius * 0.75} ${y + radius * 0.75}l${radius * 0.85} ${radius * 0.85}`, INK, 7) +
  c(x, y, radius, '#eef6ff') +
  inside +
  `<circle fill="none" stroke="${INK}" stroke-width="4.500" cx="${x}" cy="${y}" r="${radius}"/>` +
  l(
    `M${x - radius * 0.6} ${y - radius * 0.2}a${radius * 0.65} ${radius * 0.65} 0 0 1 ${radius * 0.45}-${radius * 0.45}`,
    WHITE,
    2.5,
  );
const clock = (x: number, y: number, radius: number) =>
  c(x, y, radius, INK) +
  c(x, y, radius - 3.5, WHITE) +
  l(`M${x} ${y - radius * 0.5}V${y}l${radius * 0.36} ${radius * 0.22}`, INK, 2.6) +
  c(x, y, 1.8, RED);
const pin = (x: number, y: number, fill: string, s = 1) =>
  at(
    x,
    y,
    p('M0 0C-8-10-10.500-14-10.500-19a10.500 10.500 0 1 1 21 0C10.500-14 8-10 0 0z', fill) +
      shade('M0 0v-29.500A10.500 10.500 0 0 1 10.500-19C10.500-14 8-10 0 0z') +
      c(0, -19, 4.5, WHITE),
    s,
  );
const laptop = (screen: string) =>
  r(34, 18, 92, 64, INK, 5) +
  r(38, 22, 84, 56, WHITE, 2) +
  screen +
  p('M22 84h116l-6 9H28z', STEEL) +
  p('M22 82h116v4H22z', '#c6d1de') +
  r(68, 82, 24, 2.5, STEEL, 1);
const cone = (x: number, y: number) =>
  c(x + 0.8, y + 1, 6, 'rgb(20 36 58 / .25)') +
  c(x, y, 6, RED) +
  c(x, y, 3.6, WHITE) +
  c(x, y, 1.6, RED);
const court =
  r(-600, -200, 1360, 600, FLOOR) +
  r(8, 6, 144, 108, GREEN, 3) +
  `<rect fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.500" x="12" y="10" width="136" height="100"/>`;
const mark = (x: number, y: number, value: string) => txt(x, y, 9, value, WHITE);
const epaulette = (x: number, y: number, bars: number, star = false) =>
  p(`M${x} ${y + 6}l9-8 9 8v44H${x}z`, NAVY) +
  shade(`M${x + 10} ${y - 1}l8 7v44h-8z`) +
  c(x + 9, y + 8, 2.4, '#d5dfea') +
  Array.from({ length: bars }, (_, i) => r(x + 3, y + 42 - i * 6, 12, 3, '#d5dfea')).join('') +
  (star
    ? at(
        x + 9,
        y + 21,
        p(
          'm0-5 1.500 3.200 3.500.4-2.600 2.400.7 3.500L0 2.800-3.100 4.500l.7-3.500L-5-1.400l3.500-.4z',
          GOLD,
        ),
      )
    : '');
const shapes = [
  (f: string) => c(0, 0, 7, f),
  (f: string) => r(-6.5, -6.5, 13, 13, f),
  (f: string) => p('M0-7.500 8 6.500H-8z', f),
];

export const SCENES = {
  droga: `${sun}${p('M-600 74C-200 60-40 78 40 70s90-14 720-4v360H-600z', FLOOR)}${tree(20, 74)}${tree(143, 66, 0.8)}${tree(36, 72, 0.7)}${l('M10 122C78 118 30 92 70 86s50-10 30-24 4-16 22-20', INK, 15)}${l('M10 122C78 118 30 92 70 86s50-10 30-24 4-16 22-20', WHITE, 1.8, '5 6')}${pin(48, 104, BLUE)}${pin(70, 85, GOLD)}${pin(104, 64, RED, 0.9)}${c(130, 28, 17, INK)}${c(130, 28, 13.5, GREEN)}${tick(130, 28, 1.3)}`,
  test: `${sun}${desk(92)}${plant(20, 92)}${cast(80, 34, 94)}${p('M70 74h20l4 18H66z', STEEL)}${r(32, 14, 96, 66, INK, 5)}${r(36, 18, 88, 58, WHITE, 2)}${r(36, 18, 88, 9, MID)}${c(42, 22.5, 1.6, WHITE)}${c(47, 22.5, 1.6, WHITE)}${lines(46, 34, [68, 48], 8, INK)}${[0, 1, 2, 3, 4].map((i) => (i === 3 ? c(50 + i * 15, 60, 5.5, DARK) + tick(50 + i * 15, 60, 0.6) : c(50 + i * 15, 60, 5.5, MID) + c(50 + i * 15, 60, 3.8, WHITE))).join('')}${r(134, 78, 13, 14, WHITE, 2)}${shade('M142 78h5v14h-5z')}${l('M147 81.500h2.500a2.500 2.500 0 0 1 0 6H147', WHITE, 2)}`,
  list: `${room}${cast(76, 52)}${p('M24 50 76 18l52 32v48H24z', DARK)}${r(36, 12, 80, 72, WHITE, 2)}${shade('M108 12h6a2 2 0 0 1 2 2v70h-8z')}${lines(46, 22, [38, 54, 48, 54], 9)}${c(98, 26, 7.5, RED)}${l('m95 23 6 6m0-6-6 6', WHITE, 2.2)}${p('M24 50 76 82l52-32v48H24z', MID)}${shade('M24 98 76 66l52 32z')}${clock(128, 78, 20)}`,
  bieg: `${sun}${floor}${r(-600, 104, 1360, 1.5, WHITE)}${r(-600, 114, 1360, 1.5, WHITE)}${p('M-600 78h1360v20H-600z', GREEN)}${shade('M-600 92h1360v6H-600z')}${cast(82, 32, 103)}${l('M87 38 71 45 64 59', TAN, 6)}${l('M80 64 66 80 47 78', TAN, 7.5)}${l('M80 64 71 74', INK, 11)}${p('M50 72c-5-1-9-3-11-1-2 3 0 9 2 14l5-1 1-6z', WHITE)}${l('M84 66 103 76 98 97', TAN, 7.5)}${l('M84 65 98 73', INK, 11)}${p('M93 95h8c1 3 7 3 10 5 1 2 0 3-1 3H93z', WHITE)}${l('M92 40 83 62', RED, 15)}${at(87, 52, r(-4, -4, 8, 8, WHITE, 1), 1, 22)}${l('M93 39 106 52 118 43', TAN, 6)}${l('M94 34 97 26', TAN, 6)}${at(99, 22, `<ellipse fill="${TAN}" rx="7.500" ry="8.500"/>` + p('M-8.500 2C-10-7-4-11 1-10.500S9-7 8-4C4-6 0-6-2-4c0 3-2 6-6.500 6z', HAIR), 1, 12)}${l('M26 44h18M18 56h20M28 68h14', WHITE, 2.4)}`,
  wiedza: `${room}${cast(76, 56)}${r(14, 88, 44, 10, RED, 1.5)}${r(18, 90, 40, 6, WHITE)}${r(18, 78, 38, 10, NAVY, 1.5)}${r(22, 80, 34, 6, WHITE)}${r(12, 68, 42, 10, GOLD, 1.5)}${r(16, 70, 38, 6, WHITE)}${r(56, 12, 66, 86, NAVY, 4)}${r(61, 20, 56, 73, WHITE, 1.5)}${r(78, 8, 22, 9, STEEL, 2.5)}${lines(67, 27, [44, 28], 7, INK)}${[
    'A',
    'B',
    'C',
  ]
    .map((letter, i) => {
      const y = 49 + i * 15;
      return i === 1
        ? c(71, y, 5.8, GREEN) + tick(71, y, 0.65) + r(82, y - 1.5, 28, 3, INK, 1.5)
        : c(71, y, 5.8, PAPER) +
            txt(71, y + 2.8, 7.5, letter) +
            r(82, y - 1.5, i ? 24 : 30, 3, '#b9c8d8', 1.5);
    })
    .join('')}${pencil(118, 92, 28)}`,
  psycholog: `${sun}${plant(80, 90, 0.9)}${bust(34, 48, { top: GOLD, hair: HAIR, skin: SKIN }, 1.05)}${bust(126, 48, { top: INK, shirt: WHITE, hair: BLOND, cut: 'bun', skin: SKIN }, 1.05)}${desk(90)}${p('M54 8h32a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5H64l-9 8v-8h-1a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z', WHITE)}${lines(57, 15, [26, 18], 7, MID)}${p('M103 34H79a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h16l8 7v-7a4 4 0 0 0 4-4V38a4 4 0 0 0-4-4z', DARK)}${[84, 91, 98].map((x) => c(x, 43, 2.2, WHITE)).join('')}`,
  zarobki: `${room}${cast(82, 58)}${[
    [-14, '#1f7549'],
    [-6, GREEN],
    [2, '#4fb584'],
  ]
    .map(([turn, fill]) =>
      at(
        66,
        92,
        r(-38, -48, 82, 42, fill as string, 2) +
          r(-34, -44, 74, 34, 'rgb(255 255 255 / .22)', 1) +
          c(3, -27, 11, WHITE) +
          txt(3, -23, 11, 'zł', '#1f7549'),
        1,
        turn as number,
      ),
    )
    .join(
      '',
    )}${[0, 1, 2, 3, 4].map((i) => `<ellipse fill="${i % 2 ? MID : GOLD}" cx="122" cy="${94 - i * 6}" rx="15" ry="5"/><path fill="${DARK}" d="M107 ${94 - i * 6}v3c0 6 30 6 30 0v-3c0 6-30 6-30 0z"/>`).join('')}<ellipse fill="${GOLD}" cx="122" cy="68" rx="15" ry="5"/><ellipse fill="${MID}" cx="122" cy="68" rx="9" ry="2.700"/>`,
  plan: `${room}${cast(76, 50)}${r(24, 18, 100, 80, WHITE, 4)}${p('M28 18h92a4 4 0 0 1 4 4v14H24V22a4 4 0 0 1 4-4z', RED)}${[44, 74, 104].map((x) => r(x - 2, 11, 4, 14, INK, 2)).join('')}${r(58, 26, 32, 4, WHITE, 2)}${Array.from(
    { length: 18 },
    (_, i) => {
      const x = 32 + (i % 6) * 14.4;
      const y = 43 + Math.floor(i / 6) * 17;
      const done = i < 8;
      return (
        r(x, y, 11, 12, done ? GREEN : i === 16 ? GOLD : PAPER, 2) +
        (done ? tick(x + 5.5, y + 6, 0.62) : '')
      );
    },
  ).join('')}${pencil(118, 100, 32)}`,
  matryca: `${room}${cast(74, 46)}${r(32, 8, 86, 90, WHITE, 4)}${Array.from(
    { length: 9 },
    (_, i) => {
      const x = 39 + (i % 3) * 25;
      const y = 17 + Math.floor(i / 3) * 25;
      const last = i === 8;
      return (
        r(x, y, 22, 22, last ? GOLD : PAPER, 2) +
        (last
          ? txt(x + 11, y + 16.5, 16, '?')
          : at(
              x + 11,
              y + 11,
              shapes[((i % 3) + Math.floor(i / 3)) % 3]([INK, BLUE, RED][Math.floor(i / 3)]),
            ))
      );
    },
  ).join('')}${pencil(110, 90, 38)}`,
  slowa: `${room}${cast(80, 60)}${at(46, 36, r(-32, -17, 64, 34, WHITE, 3) + txt(-3, 4, 13, 'szybki'), 1, -5)}${at(118, 36, r(-32, -17, 64, 34, WHITE, 3) + txt(3, 4, 13, 'prędki'), 1, 4)}${at(44, 80, r(-32, -17, 64, 34, GOLD, 3) + txt(0, 4, 13, 'jasny'), 1, 3)}${at(118, 80, r(-32, -17, 64, 34, INK, 3) + txt(0, 4, 13, 'ciemny', WHITE), 1, -4)}${c(82, 36, 10, GREEN)}${l('M77.500 33.500h9M77.500 38.500h9', WHITE, 2.4)}${c(81, 80, 10, DARK)}${l('M76.500 77.500h9M76.500 82.500h9M84 74l-6 12', WHITE, 2.2)}`,
  ponownie: `${room}${l('M112 28a43 43 0 1 0 11 26', DARK, 9)}${p('M97 36h30V7z', DARK)}${r(55, 32, 50, 54, WHITE, 3)}${p('M58 32h44a3 3 0 0 1 3 3v10H55V35a3 3 0 0 1 3-3z', RED)}${r(66, 27, 3.5, 10, INK, 1.7)}${r(91, 27, 3.5, 10, INK, 1.7)}${txt(80, 76, 26, '14')}`,
  dokumenty: `${room}${cast(78, 58)}${p('M22 32h34l8 9h72a3 3 0 0 1 3 3v51H22z', DARK)}${at(94, 52, sheet(-28, -42, 56, 60) + lines(-20, -33, [36, 40, 28], 7), 1, 8)}${at(64, 52, sheet(-28, -42, 56, 64), 1, -5)}${at(64, 52, photo(-21, -35, 16, { hair: HAIR, top: NAVY }) + lines(1, -33, [20, 16, 20], 7) + r(-21, -10, 42, 3, '#b9c8d8', 1.5), 1, -5)}${p('M16 56h128l-8 39a4 4 0 0 1-4 3H28a4 4 0 0 1-4-3z', MID)}${shade('M124 56h20l-8 39a4 4 0 0 1-4 3h-14z')}${r(58, 72, 44, 14, WHITE, 2)}${lines(64, 76, [32, 20], 5, STEEL)}`,
  rozmowa: `${sun}${r(-600, 84, 1360, 300, FLOOR)}${bust(38, 34, { top: INK, shirt: WHITE, tie: RED, hair: '#7a7f88' })}${bust(80, 34, { top: NAVY, shirt: WHITE, cut: 'long', hair: HAIR, skin: TAN })}${bust(122, 34, { top: INK, shirt: WHITE, tie: BLUE, hair: BLOND })}${p('M8 76h144v32H8z', WHITE)}${shade('M8 82h144v3H8zM136 82h16v26h-16z')}${r(2, 74, 156, 8, INK, 2)}${[38, 80, 122].map((x) => at(x, 71, r(-13, -2, 26, 5, WHITE, 1) + lines(-8, -0.5, [14], 1))).join('')}${r(58, 63, 5, 11, '#d6ebff', 1)}${r(100, 63, 5, 11, '#d6ebff', 1)}${txt(80, 101, 11, '36+', DARK)}${cast(80, 78, 110)}`,
  lekarz: `${room}${r(16, 8, 60, 82, WHITE, 3)}${txt(44, 34, 26, 'E')}${txt(34, 52, 15, 'F')}${txt(54, 52, 15, 'P')}${txt(29, 66, 10, 'T')}${txt(44, 66, 10, 'O')}${txt(59, 66, 10, 'Z')}${r(26, 74, 36, 2.5, RED, 1)}${lines(28, 80, [32], 1)}${bust(116, 40, { top: WHITE, shirt: BLUE, cut: 'bun', hair: HAIR }, 1.25)}${l('M102 70 84 74 71 62', WHITE, 8)}${l('M70 61 60 50', INK, 2.4)}${c(71, 62, 4.5, SKIN)}${l('M110 64v10a6 6 0 0 0 12 0V64', INK, 2)}${c(116, 80, 2.8, STEEL)}`,
  wariograf: `${sun}${bust(30, 44, { top: BLUE, hair: HAIR }, 1.15)}${r(6, 78, 48, 5, INK)}${r(24, 76.5, 12, 8, STEEL, 2)}${desk(92)}${l('M36 81c14 0 14 10 26 6', INK, 2)}${at(16, 8, r(42, 10, 86, 64, INK, 5) + r(46, 14, 78, 56, WHITE, 2) + p('M75 74h20l3 10H72z', STEEL) + l('M50 27h12l3-6 4 12 4-9 3 3h14l3-8 5 15 4-10 3 3h14', RED, 2) + l('M50 44c7-7 11 7 18 0s11 7 18 0 10-11 18 0 11 7 16 0', BLUE, 2) + l('M50 59h22l3-5 3 10 3-5h38', GREEN, 2))}${l('M104 24v46', INK, 1.2, '2 4')}`,
  stopnie: `${room}${[0, 1, 2, 3].map((i) => r(14 + i * 33, 90 - i * 8, 33, 8 + i * 8, i % 2 ? WHITE : PAPER)).join('')}${shade('M137 66h10v32h-10z')}${epaulette(21, 36, 1)}${epaulette(54, 28, 3)}${epaulette(87, 20, 1, true)}${epaulette(120, 12, 2, true)}`,
  dowod: `${room}${cast(82, 60)}${at(118, 60, r(-22, -40, 44, 74, NAVY, 3) + r(-17, -34, 34, 62, WHITE, 1.5) + lines(-12, -27, [24, 18, 24, 20], 8), 1, 9)}${r(14, 26, 98, 66, WHITE, 5)}${p('M19 26h88a5 5 0 0 1 5 5v7H14v-7a5 5 0 0 1 5-5z', RED)}${r(22, 30, 40, 4, WHITE, 2)}${photo(21, 45, 32, { hair: BLOND, cut: 'long', top: GREEN })}${lines(61, 47, [42, 30, 36, 24], 9, INK)}${c(95, 78, 7, GOLD)}${c(95, 78, 4.5, WHITE)}${pencil(110, 100, 60, 0.9)}`,
  kajdanki: `${room}${cast(80, 60)}${[46, 114].map((x) => `<circle fill="none" stroke="${STEEL}" stroke-width="9" cx="${x}" cy="66" r="24"/><circle fill="none" stroke="#d5dfea" stroke-width="2.500" cx="${x}" cy="66" r="26"/>`).join('')}${l('M60 34c4-9 12-9 14 0s12 9 14 0 9-9 13 0', INK, 4)}${r(32, 30, 28, 18, '#5d7088', 3)}${r(100, 30, 28, 18, '#5d7088', 3)}${shade('M52 30h5a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-5zM120 30h5a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-5z')}${c(46, 38, 3, INK)}${r(45, 38, 2, 6, INK)}${c(114, 38, 3, INK)}${r(113, 38, 2, 6, INK)}${at(80, 92, `<circle fill="none" stroke="${GOLD}" stroke-width="4" cx="-9" cy="0" r="5.500"/>` + r(-3, -1.7, 20, 3.4, GOLD) + r(11, 0, 3, 6, GOLD) + r(5, 0, 3, 5, GOLD), 1, -8)}`,
  szkola: `${room}${tree(4, 98, 1.3)}${tree(158, 98, 1.3)}${tree(-34, 98)}${tree(196, 98)}${l('M80 18V2', INK, 1.8)}${p('M81 2h18v5H81z', WHITE)}${p('M81 7h18v5H81z', RED)}${r(22, 44, 116, 48, WHITE)}${shade('M22 44h116v5H22zM120 44h18v48h-18z')}${p('M80 14 146 44H14z', NAVY)}${p('M80 22 122 41H38z', PAPER)}${c(80, 34, 5, GOLD)}${[30, 50, 104, 124].map((x) => r(x - 1, 54, 9, 14, BLUE, 1) + r(x - 1, 74, 9, 12, BLUE, 1)).join('')}${r(66, 56, 28, 36, NAVY, 1)}${r(69, 59, 10.5, 33, BLUE)}${r(80.5, 59, 10.5, 33, BLUE)}${[62, 96].map((x) => r(x - 1, 49, 5, 43, PAPER)).join('')}${r(16, 92, 128, 5, PAPER)}${r(10, 97, 140, 6, WHITE)}`,
  zmiany: `${room}${cast(80, 40, 108)}${c(80, 58, 48, INK)}${c(80, 58, 43, '#ffe591')}${p('M80 15a43 43 0 0 1 0 86z', NAVY)}${c(56, 50, 8.5, GOLD)}${l('M56 36v-3M56 67v-3M42 50h-3M73 50h-3M46 40l-2-2M46 60l-2 2M66 40l2-2M66 60l2 2', GOLD, 2.4)}${p('M112 60a11 11 0 1 1-5-19 9.500 9.500 0 0 0 5 19z', WHITE)}${c(97, 32, 1.3, WHITE)}${c(92, 74, 1.3, WHITE)}${c(108, 74, 1, WHITE)}${l('M80 20v4M80 92v4M118 58h-4M42 58h4', STEEL, 2.6)}${l('M80 58V32', RED, 3.4)}${l('M80 58 98 72', WHITE, 3.4)}${l('M80 58 80 58', INK, 9)}`,
  lata: `${room}${cast(80, 34)}${p('M56 6h20l12 40-16 6z', RED)}${p('M104 6H84L70 46l18 6z', BLUE)}${p('M64 6h5l12 42-4 2zM96 6h-5L79 48l4 2z', WHITE)}${c(80, 70, 29, MID)}${c(80, 70, 25, GOLD)}${shade('M80 41a29 29 0 0 1 0 58z')}${txt(80, 80, 28, '25')}${l('M34 26v8M30 30h8M128 38v8M124 42h8M126 14v6M123 17h6', WHITE, 2.4)}`,
  drzwi: `${room}${r(72, 10, 66, 88, INK, 2)}${r(78, 16, 54, 82, '#fff4c9')}${p('M78 98h54l14 12H92z', '#fff4c9')}${p('M132 16l-24 8v84l24-10z', RED)}${shade('M132 16l-24 8v84l24-10z')}${c(113, 66, 2.3, GOLD)}${cast(40, 16)}${person(40, 100, { top: BLUE, hair: HAIR, legs: INK, arms: 'M-9-46-13-28M9-46 18-32' })}${r(18, 78, 18, 14, NAVY, 2)}${l('M23 78v-4h8v4', NAVY, 2)}`,
  wykroczenia: `${room}${cast(74, 48)}${r(24, 10, 74, 88, DARK, 3)}${r(28, 16, 66, 78, WHITE, 1.5)}${r(28, 16, 66, 14, NAVY)}${txt(61, 26.5, 9, 'MANDAT', WHITE)}${lines(35, 38, [48, 36, 44], 9)}${r(35, 70, 40, 15, GOLD, 2)}${txt(55, 81.5, 10.5, '200 zł')}${p('M116 42a4 4 0 0 1 7 0l22 40a4 4 0 0 1-3.500 6h-44a4 4 0 0 1-3.500-6z', INK)}${p('M118 48a1.800 1.800 0 0 1 3 0l18 33a1.800 1.800 0 0 1-1.500 2.600h-36A1.800 1.800 0 0 1 100 81z', GOLD)}${l('M119.500 58v11', INK, 4)}${c(119.5, 77, 2.4, INK)}`,
  hierarchia: `${sun}${l('M80 40v12M42 66V52h76v14M42 80v10M118 80v10M24 98v-8h36v8M100 98v-8h36v8', INK, 2.6)}${avatar(80, 24, 17, { top: INK, shirt: WHITE, hair: '#7a7f88' })}${avatar(42, 66, 14, { hair: HAIR, cut: 'bun', top: NAVY })}${avatar(118, 66, 14, { hair: BLOND, top: NAVY })}${avatar(24, 104, 10, { skin: TAN, top: BLUE })}${avatar(60, 104, 10, { cut: 'long', hair: BLOND, top: BLUE })}${avatar(100, 104, 10, { cut: 'bald', top: BLUE })}${avatar(136, 104, 10, { cut: 'bun', skin: TAN, top: BLUE })}`,
  prawoJazdy: `${room}${cast(78, 60)}${r(12, 22, 118, 74, '#ffdbe0', 6)}${p('M18 22h106a6 6 0 0 1 6 6v8H12v-8a6 6 0 0 1 6-6z', NAVY)}${txt(70, 33, 8.5, 'PRAWO JAZDY', WHITE)}${photo(20, 45, 30, { hair: HAIR, top: BLUE })}${lines(58, 47, [44, 32, 38], 8, INK)}${at(80, 84, p('M-22 2v-7l6-2 5-7h16l7 7 9 2v7z', BLUE) + p('M-13-7l3-5h5v5zM-3-12h7l5 5H-3z', WHITE) + c(-13, 2, 3.8, INK) + c(12, 2, 3.8, INK), 0.95)}${c(128, 82, 20, WHITE)}${c(128, 82, 17, RED)}${r(117, 78.5, 22, 7, WHITE, 1.5)}`,
  pytania: `${room}${cast(74, 52)}${at(66, 56, r(-34, -42, 68, 84, NAVY, 3), 1, -7)}${sheet(36, 12, 72, 86)}${lines(45, 21, [50, 36], 8, INK)}${[
    'A',
    'B',
    'C',
    'D',
  ]
    .map((letter, i) => {
      const y = 44 + i * 13;
      return (
        (i === 2
          ? c(50, y, 5, GREEN) + tick(50, y, 0.55)
          : c(50, y, 5, PAPER) + txt(50, y + 2.4, 6.5, letter)) +
        r(60, y - 1.5, [32, 26, 34, 22][i], 3, i === 2 ? INK : '#b9c8d8', 1.5)
      );
    })
    .join(
      '',
    )}${p('M112 8h24a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8h-10l-11 10V44h-3a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8z', RED)}${txt(124, 36, 26, '?', WHITE)}`,
  etyka: `${room}${cast(80, 30)}${p('M58 98c0-6 8-8 17-9h10c9 1 17 3 17 9z', INK)}${r(77, 24, 6, 66, INK, 1)}${l('M34 34c18-6 28-4 46-4s28-2 46 4', GOLD, 5)}${c(80, 22, 6.5, GOLD)}${l('M36 34 20 68M36 34l16 34M124 34l-16 34M124 34l16 34', INK, 1.6)}${p('M14 68h44a22 17 0 0 1-44 0zM102 68h44a22 17 0 0 1-44 0z', GOLD)}${shade('M40 68h18a22 17 0 0 1-22 17c5-4 5-12 4-17zM128 68h18a22 17 0 0 1-22 17c5-4 5-12 4-17z')}${r(25, 58, 22, 10, NAVY, 1)}${r(28, 60, 19, 6, WHITE)}${p('M124 67c-9-6-11-10-11-13a5.500 5.500 0 0 1 11-2 5.500 5.500 0 0 1 11 2c0 3-2 7-11 13z', RED)}`,
  kontrolaDrogowa: `${sun}${p('M-600 80h1360v18H-600z', GREEN)}${r(-600, 90, 1360, 300, '#4a5b70')}${l('M-590 112h1340', WHITE, 2.5, '16 14')}${tree(16, 84, 0.9)}${tree(-30, 84)}${tree(190, 84)}${cast(56, 50, 101)}${p('M8 94V76c0-4 3-6 7-7l13-3 12-17c2-3 4-4 8-4h25c4 0 7 1 9 4l12 16c9 1 14 5 14 11v18z', BLUE)}${shade('M8 86h100v8H8z')}${p('M36 65l9-13c1-1 2-2 4-2h9v15zM62 50h11c2 0 4 1 5 2l9 13H62z', '#d6ebff')}${at(72, 60, head({ hair: HAIR }), 0.52)}${r(100, 74, 8, 5, GOLD, 1.5)}${r(8, 74, 5, 6, RED, 1.5)}${[32, 86].map((x) => c(x, 95, 9.5, INK) + c(x, 95, 4.5, '#c6d1de')).join('')}${cast(134, 12, 102)}${person(134, 102, { top: NAVY, legs: INK, hair: HAIR, arms: 'M-9-46-17-54M9-46l3 18' }, 1.05)}${at(134, 102, p('M-9.500-29v-20h5l4.500 6 4.500-6h5v20z', '#d5e04a') + r(-9.5, -36, 19, 3, WHITE) + p('M-7-68c0-7 14-7 14 0z', NAVY) + r(-8, -69, 16, 2.5, INK, 1), 1.05)}${l('M116 45V32', WHITE, 3)}${c(116, 22, 10.5, RED)}${c(116, 22, 7, WHITE)}`,
  cyber: `${sun}${desk(92)}${laptop(`${r(38, 22, 84, 56, '#10243f', 2)}${l('m45 32 5 4-5 4M54 41h9', '#7ddba0', 2)}${lines(45, 49, [26, 18, 30], 8, '#4b6a94')}${lines(68, 31, [14], 8, '#8fc4f5')}`)}${p('M100 24c8 6 15 7 22 7 0 24-7 36-22 44-15-8-22-20-22-44 7 0 14-1 22-7z', WHITE)}${p('M100 30c6 4 11 5.500 17 6-1 17-6 26-17 32.500C89 62 84 53 83 36c6-.5 11-2 17-6z', BLUE)}${shade('M100 30c6 4 11 5.500 17 6-1 17-6 26-17 32.500z')}${l('M95 47v-3a5 5 0 0 1 10 0v3', WHITE, 2.6)}${r(91.5, 46.5, 17, 13, WHITE, 2)}${c(100, 52, 2, INK)}${r(99.2, 52, 1.6, 4, INK)}`,
  siec: `${room}${r(12, 6, 136, 88, '#8a5a3c', 3)}${r(16, 10, 128, 80, '#e2b48a', 1)}${at(38, 34, r(-13, -16, 26, 32, WHITE, 1) + photo(-9.5, -13, 19, { hair: HAIR, top: INK }), 1, -5)}${at(122, 30, r(-13, -16, 26, 32, WHITE, 1) + photo(-9.5, -13, 19, { hair: BLOND, cut: 'long', top: RED }), 1, 5)}${at(36, 72, r(-15, -10, 30, 20, WHITE, 1) + lines(-10, -5, [20, 14], 6), 1, 4)}${at(80, 28, r(-11, -9, 22, 18, GOLD, 1) + lines(-7, -4, [14, 9], 5, DARK), 1, -3)}${l('M38 20 80 21 122 16M38 20 36 64 80 21M122 16 92 62 36 64', RED, 1.6)}${[
    [38, 20],
    [80, 21],
    [122, 16],
    [36, 64],
  ]
    .map(([x, y]) => c(x, y, 2.6, RED))
    .join(
      '',
    )}${magnifier(98, 66, 21, at(98, 64, head({ hair: HAIR, cut: 'short' }) + p('M-15 24a15 10 0 0 1 30 0z', INK), 0.82))}`,
  kontrola: `${room}${cast(76, 54)}${p('M20 24h30l6 7h50v67H20z', DARK)}${sheet(28, 14, 70, 78)}${photo(36, 23, 24, { hair: BLOND, top: NAVY })}${lines(67, 25, [24, 18, 22], 9)}${lines(36, 60, [52, 44, 52], 9)}${p('M20 82h86v16H20z', MID)}${magnifier(112, 62, 20, tick(112, 62, 1.7, GREEN))}`,
  lina: `${sun}${floor}${r(88, 14, 600, 84, DARK)}${r(80, 8, 620, 8, INK)}${[98, 122, 146, 170, 194, 218].map((x) => [26, 50, 74].map((y) => r(x, y, 14, 14, '#d6ebff', 1) + p(`M${x} ${y + 14}l9-14h5v3l-7 11z`, WHITE)).join('')).join('')}${l('M54 10h30M54 10v94', WHITE, 2.4)}${l('M57 58 74 66 88 62', INK, 8)}${l('M57 60 72 78 88 80', INK, 8)}${p('M86 56h5v11h-5zM86 75h5v11h-5z', '#0c1524')}${l('M60 38 55 58', NAVY, 14)}${r(47, 40, 8, 17, INK, 2)}${l('M61 38 66 27 55 22', NAVY, 5.5)}${l('M57 42 62 58 55 68', NAVY, 5.5)}${c(54.5, 22, 3, INK)}${c(55, 68, 3, INK)}${l('M50 54h13', GOLD, 2.6)}${at(65, 29, `<ellipse fill="${SKIN}" rx="6.500" ry="7"/>` + p('M-8 1C-9-6-5-9.500 0-9.500S9-6 8 1c-3-2-5-2.500-8-2.500S-5-1-8 1z', INK))}`,
  granica: `${sun}${p('M-600 84-380 40-240 70-120 34 -20 66 30 38 74 66 110 44 170 74 260 36 400 70 560 40 760 84z', LIGHT)}${p('M-600 86C-200 62 0 92 90 78s400-10 670 0v320H-600z', GREEN)}${p('M-600 98C-200 88 60 104 160 94s400 0 600 0v320H-600z', FLOOR)}${tree(22, 86)}${tree(38, 90, 0.8)}${tree(-40, 86, 1.1)}${tree(212, 88)}${tree(148, 86, 0.8)}${cast(82, 26, 104)}${r(68, 14, 24, 88, WHITE, 2)}${[14, 44, 74].map((y) => p(`M68 ${y + 10}l24-10v14l-24 10z`, RED)).join('')}${shade('M84 14h6a2 2 0 0 1 2 2v86h-8z')}${p('M64 14 80 4l16 10z', INK)}${r(60, 98, 40, 7, STEEL, 1)}${l('M100 72h78', WHITE, 6)}${l('M108 72h10M128 72h10M148 72h10M168 72h10', RED, 6)}`,
  rzut: `${sun}${floor}${l('M22 102h130', WHITE, 2)}${[74, 94, 114, 134].map((x) => l(`M${x} 99v6`, WHITE, 1.8)).join('')}${cast(52, 22, 103)}${l('M60 14c36-8 66 24 74 70', DARK, 1.8, '1 6')}${l('M52 72 41 100', SKIN, 7)}${l('M52 72 45 88', NAVY, 10)}${l('M54 72 66 99', SKIN, 7)}${l('M54 72 61 87', NAVY, 10)}${r(33, 98, 13, 5, WHITE, 2)}${r(61, 98, 13, 5, WHITE, 2)}${l('M56 47 40 38 41 20', SKIN, 5.5)}${l('M56 46 53 69', RED, 14)}${l('M57 47 46 34 49 20', SKIN, 5.5)}${at(59, 32, `<ellipse fill="${SKIN}" rx="7.500" ry="8.500"/>` + p('M-8.500 2C-10-7-4-11 1-10.500S9-7 8-4C4-6 0-6-2-4c0 3-2 6-6.500 6z', HAIR))}${c(45, 13, 9.5, INK)}${l('M37 10c5 3 11 3 16 0', STEEL, 1.6)}${c(136, 92, 9.5, INK)}${l('M128 89c5 3 11 3 16 0', STEEL, 1.6)}`,
  siady: `${sun}${floor}${[20, 36, 52, 68, 84].map((y) => r(116, y, 30, 4, '#e2a35c', 2)).join('')}${r(114, 8, 5, 92, '#9a6233', 1)}${r(143, 8, 5, 92, '#9a6233', 1)}${r(12, 94, 104, 8, BLUE, 2)}${shade('M12 98h104v4H12z')}${l('M26 78C24 60 30 46 40 38', WHITE, 2.2, '1 6')}${l('M72 87 95 62 111 89', TAN, 8)}${l('M72 87 90 67', INK, 11)}${p('M104 86h9c2 1 7 2 9 4v4h-18z', WHITE)}${l('M72 86 57 61', GOLD, 15)}${at(51, 45, `<ellipse fill="${TAN}" rx="7.500" ry="8.500"/>` + p('M-8 4C-11-5-6-11 0-10.500S7-8 6-6C1-7-2-4-3 1z', HAIR), 1, 6)}${l('M59 62 70 48 53 40', TAN, 5.5)}`,
  zmiana: `${court}${l('M34 88V36c0-22 22-22 28-6 6 18 10 44 18 44s12-26 18-44c6-16 28-16 28 6v50c0 22-22 22-28 6-6-18-10-46-18-46S68 74 62 92c-6 16-28 16-28-6z', GOLD, 3)}${p('m34 54 6 11H28zM126 68l6-11h-12z', GOLD)}${l('M16 88h22', WHITE, 4)}${cone(46, 86)}${cone(46, 34)}${cone(114, 34)}${cone(114, 86)}${cone(80, 60)}<g class="t">${mark(46, 51, 'B')}${mark(114, 51, 'C')}${mark(46, 75, 'A')}${mark(114, 75, 'D')}${mark(93, 63, 'E')}${mark(80, 21, '5 m')}${mark(138, 48, '3 m')}${mark(22.5, 82, 'start')}</g>`,
  stojaki: `${court}${l('M34 22v76M126 22v76', 'rgb(255 255 255 / .5)', 1.5, '3 5')}${l('M34 42h92a18 18 0 0 1 0 36H34a18 18 0 0 1 0-36z', GOLD, 3)}${p('m86 42-11 6.500v-13zM74 78l11-6.500v13z', GOLD)}${cone(34, 60)}${cone(126, 60)}<g class="t">${mark(80, 63, '10 m')}</g>`,
  punkty: `${room}${cast(80, 60)}${r(14, 72, 40, 26, WHITE, 2)}${r(54, 54, 44, 44, PAPER, 2)}${r(98, 64, 40, 34, WHITE, 2)}${shade('M46 72h8v26h-8zM88 64h10v34H88zM130 64h6a2 2 0 0 1 2 2v32h-8z')}${txt(34, 91, 15, '+5')}${txt(76, 83, 19, '+8')}${txt(118, 87, 15, '+4')}${at(34, 62, p('M-22 2v-7l6-2 5-7h16l7 7 9 2v7z', BLUE) + p('M-13-7l3-5h5v5zM-3-12h7l5 5H-3z', WHITE) + c(-13, 3, 4, INK) + c(12, 3, 4, INK), 0.85)}${at(76, 34, p('M-13 0v11c0 6 26 6 26 0V0z', NAVY) + p('M0-13 28-1 0 11-28-1z', INK) + l('M-22 1v11', RED, 2.4) + c(-22, 14, 3, RED))}${at(118, 50, p('M-17-14h34a4 4 0 0 1 4 4V4a4 4 0 0 1-4 4H-2l-8 7V8h-7a4 4 0 0 1-4-4v-14a4 4 0 0 1 4-4z', RED) + txt(0, 1.5, 11, 'B2', WHITE))}`,
  mieszkanie: `${room}${tree(6, 98, 1.2)}${tree(-34, 98)}${tree(196, 98)}${cast(76, 56)}${r(28, 34, 62, 64, WHITE)}${shade('M80 34h10v64H80z')}${r(24, 28, 70, 7, NAVY, 1)}${[36, 53, 70].map((x) => r(x, 43, 11, 12, x === 53 ? GOLD : BLUE, 1) + (x === 53 ? '' : r(x, 63, 11, 12, BLUE, 1))).join('')}${r(52, 66, 14, 32, NAVY, 1)}${c(63, 83, 1.3, GOLD)}${at(118, 70, `<circle fill="none" stroke="${GOLD}" stroke-width="8" cx="0" cy="-18" r="12"/>` + r(-3.5, -6, 7, 36, GOLD) + r(3, 14, 9, 5, GOLD) + r(3, 23, 7, 5, GOLD) + shade('M0-6h3.500v36H0z'), 1, 24)}${l('M126 24v8M122 28h8M146 46v6M143 49h6', WHITE, 2.4)}`,
  studia: `${room}${cast(80, 58)}${r(24, 86, 84, 12, RED, 1.5)}${r(30, 88.5, 78, 7, WHITE)}${r(32, 74, 74, 12, BLUE, 1.5)}${r(32, 76.5, 68, 7, WHITE)}${r(26, 62, 76, 12, GREEN, 1.5)}${r(32, 64.5, 70, 7, WHITE)}${p('M42 36v18c0 10 48 10 48 0V36z', NAVY)}${shade('M76 36h14v18c0 4-6 6-14 7z')}${p('M66 14 118 34 66 54 14 34z', INK)}${l('M66 34 104 40v18', GOLD, 2.6)}${r(100.5, 57, 7, 13, GOLD, 2)}${at(132, 98, r(-10, -52, 20, 52, NAVY, 2) + p('m0-46 2.700 5.800 6.300.7-4.700 4.300 1.300 6.300L0-32l-5.600 3.100 1.300-6.300L-9-39.500l6.300-.7z', GOLD) + r(-6, -16, 12, 3, '#d5dfea') + r(-6, -10, 12, 3, '#d5dfea'))}`,
  konstytucja: `${room}${cast(74, 54)}${r(26, 14, 78, 84, '#a83a20', 4)}${r(32, 90, 70, 6, WHITE, 1)}${r(26, 14, 10, 76, '#8c2f19', 3)}${shade('M94 14h6a4 4 0 0 1 4 4v72H94z')}${r(46, 24, 48, 2.5, GOLD)}${r(46, 78, 48, 2.5, GOLD)}${txt(70, 65, 40, '§', GOLD)}${p('M84 86h9v24l-4.500-5-4.500 5z', GOLD)}${at(126, 62, p('M0-28C8-22 15-20.500 22-20.500 22 6 15 18 0 27-15 18-22 6-22-20.500-15-20.500-8-22 0-28z', WHITE) + p('M0-21C6-17 11-15.500 16-15 15 4 10 13 0 20-10 13-15 4-16-15-11-15.500-6-17 0-21z', BLUE) + shade('M0-21C6-17 11-15.500 16-15 15 4 10 13 0 20z') + tick(0, 0, 1.7))}`,
  logika: `${room}${cast(80, 56)}${at(38, 58, p('M0 0h12a6.500 6.500 0 1 1 13 0h13v13a6.500 6.500 0 1 0 0 13v14H0z', BLUE))}${at(76, 58, p('M0 0h40v40H0V26a6.500 6.500 0 1 1 0-13z', GREEN) + shade('M30 0h10v40H30z'))}${at(38, 18, p('M0 0h38v13a6.500 6.500 0 1 0 0 13v14H25a6.500 6.500 0 1 0-13 0H0z', RED))}${at(86, 6, p('M0 0h40v40H0V26a6.500 6.500 0 1 1 0-13z', GOLD) + txt(21, 29, 24, '?'), 1, 12)}${l('M136 30l8-4M134 46h9M22 30l-8-4M24 46h-9', WHITE, 2.4)}`,
  terminy: `${room}${cast(80, 64)}${[
    [32, 'VI', '15', BLUE],
    [80, 'IX', '29', RED],
    [128, 'XII', '30', GREEN],
  ]
    .map(
      ([x, month, day, color], i) =>
        r(+x - 21, i === 1 ? 26 : 36, 42, i === 1 ? 72 : 62, WHITE, 3) +
        p(
          `M${+x - 18} ${i === 1 ? 26 : 36}h36a3 3 0 0 1 3 3v15h-42V${i === 1 ? 29 : 39}a3 3 0 0 1 3-3z`,
          `${color}`,
        ) +
        shade(`M${+x + 13} ${i === 1 ? 44 : 54}h8v${i === 1 ? 54 : 44}h-8z`) +
        txt(+x, i === 1 ? 40 : 50, 12, `${month}`, WHITE) +
        txt(+x, i === 1 ? 74 : 78, 22, `${day}`) +
        r(+x - 13, i === 1 ? 84 : 87, 26, 3, PAPER, 1.5) +
        r(+x - 12, i === 1 ? 21 : 31, 3, 10, INK, 1.5) +
        r(+x + 9, i === 1 ? 21 : 31, 3, 10, INK, 1.5),
    )
    .join('')}`,
  wymagania: `${room}${cast(62, 44)}${cast(128, 22)}${sheet(24, 14, 74, 84)}${shade('M90 14h6a2 2 0 0 1 2 2v71h-8z')}${[
    28, 46, 64, 82,
  ]
    .map(
      (y, i) =>
        c(37, y, 6, i === 3 ? GOLD : GREEN) +
        (i === 3 ? '' : tick(37, y, 0.7)) +
        r(49, y - 1.5, [36, 30, 34, 22][i], 3, STEEL, 1.5),
    )
    .join(
      '',
    )}${person(128, 98, { top: BLUE, cut: 'bun', hair: HAIR, legs: NAVY, arms: 'M-9-46-20-54M9-46l3 18' }, 1.05)}`,
  kontrakt: `${room}${cast(72, 50)}${at(70, 56, sheet(-38, -44, 76, 86) + txt(0, -28, 9, 'KONTRAKT') + lines(-28, -20, [56, 48, 54, 40], 8) + l('M-26 28c4-10 8-10 7-2s6 2 9-4 5 6 10 2', BLUE, 2.4) + r(-28, 34, 34, 1.6, STEEL) + c(22, 26, 9, RED) + `<circle fill="none" stroke="${WHITE}" stroke-width="1.500" cx="22" cy="26" r="6"/>`, 1, -4)}${at(134, 98, r(-14, -52, 28, 52, GOLD, 3) + shade('M6-52h5a3 3 0 0 1 3 3v46a3 3 0 0 1-3 3H6z') + txt(-1, -28, 13, '3–5') + txt(-1, -13, 10, 'lat'))}${pencil(62, 84, 42, 0.8)}`,
  zwolnienie: `${room}${cast(80, 60)}${r(18, 44, 6, 54, NAVY, 2)}${r(136, 60, 6, 38, NAVY, 2)}${r(20, 76, 120, 14, NAVY, 2)}${r(24, 66, 114, 14, WHITE, 5)}${r(26, 54, 32, 16, PAPER, 7)}${at(46, 52, head({ hair: BLOND }), 1, -78)}${p('M53 80c0-14 4-25 16-26 26-2 47 2 67 8v18z', BLUE)}${shade('M53 74h83v6H53z')}${l('M69 55c7 7 9 15 8 25', WHITE, 2.4)}${at(104, 30, r(-20, -20, 40, 34, WHITE, 5) + p('M-4 12h8L0 19z', WHITE) + r(-3.5, -14, 7, 22, RED, 1) + r(-11, -6.5, 22, 7, RED, 1))}`,
  dodatki: `${room}${cast(80, 58)}${p('M30 44h88a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V50a6 6 0 0 1 6-6z', NAVY)}${at(58, 40, r(-22, -18, 44, 26, GREEN, 2) + c(0, -5, 7, WHITE), 1, -8)}${at(92, 38, r(-22, -18, 44, 26, '#4fb584', 2) + c(0, -5, 7, WHITE), 1, 7)}${p('M24 54h100v38a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6z', BLUE)}${shade('M112 54h12v38a6 6 0 0 1-6 6h-6z')}${r(98, 66, 34, 18, NAVY, 5)}${c(108, 75, 4, GOLD)}${at(56, 76, c(0, 0, 13, GOLD) + `<circle fill="none" stroke="${WHITE}" stroke-width="2" r="9.500"/>` + txt(0, 4.5, 12, '13'))}${[0, 1, 2].map((i) => r(134, 92 - i * 7, 22, 6, GOLD, 2) + shade(`M150 ${92 - i * 7}h4a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-4z`)).join('')}`,
  bron: `${room}${cast(58, 34)}${cast(124, 26)}${l('M58 60v36M40 98l18-14 18 14', INK, 4)}${c(58, 44, 34, WHITE)}${c(58, 44, 26, NAVY)}${c(58, 44, 18, WHITE)}${c(58, 44, 10, RED)}${[
    [54, 40],
    [63, 46],
    [57, 49],
  ]
    .map(([x, y]) => c(x, y, 2.2, INK))
    .join(
      '',
    )}${l('M106 84V74a18 18 0 0 1 36 0v10', INK, 5)}${r(98, 76, 14, 22, GOLD, 5)}${r(136, 76, 14, 22, GOLD, 5)}${shade('M107 76a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5zM145 76a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5z')}`,
  ranking: `${room}${cast(80, 60)}${[
    [20, 40, 58, STEEL, 2],
    [60, 40, 74, GOLD, 1],
    [100, 40, 44, '#c98a3c', 3],
  ]
    .map(
      ([x, w, h, color, place]) =>
        r(+x, 98 - +h * 0.7, +w, +h * 0.7, `${color}`, 2) +
        shade(`M${+x + +w - 8} ${98 - +h * 0.7}h8v${+h * 0.7}h-8z`) +
        txt(+x + 18, 98 - +h * 0.7 + 20, 16, `${place}`, WHITE),
    )
    .join(
      '',
    )}${person(78, 46, { top: BLUE, legs: NAVY }, 0.62)}${person(38, 57, { top: RED, cut: 'long', legs: NAVY }, 0.62)}${person(118, 67, { top: GREEN, skin: TAN, legs: NAVY }, 0.62)}`,
  warszawa: `${room}${cast(82, 58)}<g transform="translate(11.2 13.7) scale(0.86)">${r(22, 62, 26, 36, STEEL, 1)}${r(118, 54, 24, 44, STEEL, 1)}${shade('M134 54h8v44h-8z')}${[0, 1, 2, 3].map((i) => r(26, 67 + i * 7, 18, 3, WHITE) + r(122, 60 + i * 8, 12, 3, WHITE)).join('')}${r(48, 74, 68, 24, NAVY)}${r(56, 60, 52, 16, NAVY)}${r(66, 34, 32, 64, BLUE)}${r(71, 24, 22, 12, BLUE)}${p('M75 24l5-9h4l5 9z', NAVY)}${l('M82 16V-4', INK, 2.4)}${shade('M88 24h5v10h5v64H88z')}${[72, 79, 86].map((x) => r(x, 40, 3, 34, WHITE)).join('')}${[53, 60, 101, 108].map((x) => r(x, 80, 4, 8, GOLD)).join('')}${r(76, 82, 12, 16, INK, 1)}</g>`,
  krakow: `${room}${cast(82, 52)}<g transform="translate(12.8 15.7) scale(0.84)">${r(56, 58, 58, 40, RED)}${p('M52 58l33-22 33 22z', NAVY)}${r(38, 26, 24, 72, RED)}${r(100, 38, 24, 60, RED)}${shade('M54 26h8v72h-8zM116 38h8v60h-8z')}${p('M38 26h24l-6-12-6-20-6 20z', NAVY)}${[-1, 1].map((i) => p(`M${50 + i * 10 - 3} 26l3-12 3 12z`, NAVY)).join('')}${c(50, 4, 2.4, GOLD)}${p('M100 38c0-14 24-14 24 0z', GREEN)}${l('M112 27v-9', INK, 2)}${[46, 108].map((x, i) => p(`M${x} ${i ? 66 : 58}v-12a4 4 0 0 1 8 0v12z`, WHITE)).join('')}${p('M78 98V82a7 7 0 0 1 14 0v16z', INK)}${c(85, 61, 6, GOLD)}</g>`,
  wroclaw: `${sun}${floor}${p('M-600 88h1360v40H-600z', BLUE)}${l('M20 100h22M66 108h28M118 101h20', WHITE, 2)}${l('M-60 72C-10 66 14 50 36 22M36 22c20 48 68 48 88 0M124 22c22 28 46 44 96 50', INK, 2.6)}${[46, 57, 68, 80, 92, 103, 114].map((x, i) => l(`M${x} ${[42, 52, 57, 58, 57, 52, 42][i]}V74`, INK, 1.4)).join('')}${[14, 2, 146, 158].map((x, i) => l(`M${x} ${[50, 61, 47, 57][i]}V74`, INK, 1.4)).join('')}${[24, 112].map((x) => r(x, 14, 24, 80, RED, 1) + shade(`M${x + 17} 14h7v80h-7z`) + r(x - 3, 10, 30, 6, NAVY, 1) + p(`M${x + 7} 74V52a5 5 0 0 1 10 0v22z`, WHITE)).join('')}${r(-600, 73, 1360, 7, NAVY)}`,
  poznan: `${room}${cast(80, 54)}<g transform="translate(12.8 15.7) scale(0.84)">${r(34, 48, 92, 50, WHITE)}${shade('M116 48h10v50h-10z')}${r(30, 42, 100, 7, GREEN, 1)}${[0, 1, 2].map((k) => [0, 1, 2, 3, 4].map((i) => p(`M${40 + i * 17} ${64 + k * 16}v-6a5.500 5.500 0 0 1 11 0v6z`, k === 2 ? INK : NAVY)).join('')).join('')}${r(70, 14, 20, 30, WHITE)}${shade('M84 14h6v28h-6z')}${c(80, 26, 6, GOLD)}${l('M80 22v4l3 2', INK, 1.6)}${p('M68 14h24l-6-8H74z', GREEN)}${r(76, -2, 8, 8, WHITE)}${p('M74-2h12L80-14z', GREEN)}${[38, 122].map((x) => r(x - 5, 32, 10, 11, WHITE) + p(`M${x - 6} 32h12l-6-12z`, GREEN)).join('')}</g>`,
  lodz: `${room}${cast(80, 60)}${r(118, 8, 12, 60, '#a8402a')}${shade('M125 8h5v60h-5z')}${r(116, 5, 16, 5, INK, 1)}${r(24, 44, 112, 54, RED)}${shade('M126 44h10v54h-10z')}${[24, 52, 80, 108].map((x) => p(`M${x} 44V32l28 12z`, NAVY)).join('')}${[0, 1].map((k) => [32, 52, 96, 116].map((x) => p(`M${x} ${66 + k * 22}V${56 + k * 22}a6 6 0 0 1 12 0v${10}z`, WHITE) + l(`M${x + 6} ${51 + k * 22}v14`, NAVY, 1.4)).join('')).join('')}${p('M70 98V74a10 10 0 0 1 20 0v24z', INK)}${r(66, 50, 28, 9, GOLD, 1.5)}`,
  katowice: `${room}${cast(80, 66)}${p('M34 98l8-22h76l8 22z', NAVY)}${p('M12 60c0-6 26-24 68-24s68 18 68 24c0 5-22 18-68 18S12 65 12 60z', STEEL)}${shade('M148 60c0 5-22 18-68 18-10 0-20-.600-28-1.700 50 1.700 84-8.300 90-20.300 4 2 6 3 6 4z')}${`<ellipse fill="${PAPER}" cx="80" cy="50" rx="44" ry="11"/>`}${`<ellipse fill="${WHITE}" cx="80" cy="47" rx="26" ry="6"/>`}${[26, 44, 62, 80, 98, 116, 134].map((x, i) => r(x - 5, [61, 66, 69, 70, 69, 66, 61][i], 10, 3.5, GOLD, 1.5)).join('')}${[52, 66, 80, 94, 108].map((x) => r(x - 4, 84, 8, 14, x === 80 ? GOLD : WHITE, 1)).join('')}`,
  gdansk: `${sun}${floor}${p('M-600 97h1360v40H-600z', BLUE)}${l('M22 107h24M72 113h28M118 106h18', WHITE, 2)}<g transform="translate(12.8 15.7) scale(0.84)">${[34, 100].map((x) => r(x, 30, 26, 68, RED) + shade(`M${x + 18} 30h8v68h-8z`) + p(`M${x - 2} 30h30l-6-12H${x + 4}z`, NAVY)).join('')}${[42, 108].map((x) => [44, 62].map((y) => p(`M${x} ${y + 8}v-6a5 5 0 0 1 10 0v6z`, WHITE)).join('')).join('')}${p('M56 98V26h48v72z', INK)}${p('M50 34h60v22H50z', INK)}${p('M50 34L80-10l30 44z', NAVY)}${[60, 70, 80, 90, 100].map((x) => l(`M${x} 38v14`, STEEL, 1.4)).join('')}${p('M62 98V72h36v26z', NAVY)}${l('M80 56v24', GOLD, 2)}${l('M80 80a4 4 0 1 0 4 4', GOLD, 2)}${r(74, 14, 12, 9, GOLD, 1)}</g>`,
  szczecin: `${room}${cast(80, 64)}${p('M18 98V52l9-24 9 24 10-34 10 34 9-26 9 26 11-38 11 38 9-24 9 24 10-30 10 30v46z', WHITE)}${[27, 46, 65, 85, 105, 124].map((x, i) => shade(`M${x} ${[28, 18, 26, 14, 28, 22][i]}l${[9, 10, 9, 11, 9, 10][i]} ${[24, 34, 26, 38, 24, 30][i]}h-${[9, 10, 9, 11, 9, 10][i]}z`)).join('')}${[24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 128].map((x) => l(`M${x} 58v26`, STEEL, 1)).join('')}${r(18, 86, 116, 12, NAVY)}${[28, 48, 88, 108].map((x) => r(x, 89, 12, 9, GOLD, 1)).join('')}${r(70, 87, 12, 11, PAPER, 1)}`,
  lublin: `${room}${cast(80, 40)}<g transform="translate(26.4 32.3) scale(0.67)">${r(48, 46, 64, 52, RED)}${shade('M100 46h12v52h-12z')}${p('M66 98V78a14 14 0 0 1 28 0v20z', INK)}${[54, 98].map((x) => r(x, 56, 8, 11, WHITE, 1)).join('')}${r(44, 41, 72, 6, GOLD, 1)}${p('M58 41V14l6-5h32l6 5v27z', WHITE)}${shade('M92 9h4l6 5v27H92z')}${c(80, 25, 8, NAVY)}${l('M80 20v5l4 3', WHITE, 1.8)}${p('M56 10c4-16 14-14 16-24h16c2 10 12 8 16 24z', GREEN)}${r(74, -22, 12, 8, WHITE)}${p('M72-22c2-8 6-8 8-16 2 8 6 8 8 16z', GREEN)}</g>`,
  bydgoszcz: `${sun}${floor}${p('M-600 92h1360v40H-600z', BLUE)}${l('M24 104h22M70 112h26M116 103h20', WHITE, 2)}${[18, 60, 102].map((x, i) => p(`M${x} 92V44l20-${[22, 27, 22][i]} 20 ${[22, 27, 22][i]}v48z`, PAPER) + shade(`M${x + 32} 92V35l8 9v48z`) + p(`M${x - 4} 47L${x + 20} ${[18, 13, 18][i]}l24 ${[29, 34, 29][i]}h-7L${x + 20} ${[26, 21, 26][i]} ${x + 3} 47z`, RED) + l(`M${x + 1} 47v44M${x + 39} 47v44M${x + 1} 60h38M${x + 1} 76h38M${x + 13} 47v44M${x + 27} 47v44M${x + 1} 60l12-13M${x + 39} 60L${x + 27} 47`, INK, 2) + r(x + 16, 80, 8, 12, INK) + r(x + 17, 64, 6, 7, NAVY, 0.5)).join('')}`,
  bialystok: `${room}${cast(80, 70)}${r(14, 60, 132, 38, WHITE)}${p('M10 60l8-14h40l6 14zM96 60l6-14h40l8 14z', GREEN)}${[14, 126].map((x) => r(x, 44, 20, 54, WHITE) + p(`M${x - 2} 44c2-12 22-12 24 0z`, GREEN) + l(`M${x + 10} 35v-6`, GOLD, 2)).join('')}${shade('M138 44h8v54h-8z')}${r(58, 44, 44, 54, PAPER)}${p('M54 44l26-17 26 17z', WHITE)}${shade('M80 27l26 17H80z')}${c(80, 37, 3.5, GOLD)}${[62, 74, 86, 98].map((x) => r(x - 2, 47, 4, 51, WHITE)).join('')}${p('M75 98V80a5 5 0 0 1 10 0v18z', INK)}${[68, 80, 92].map((x) => r(x - 3, 54, 6, 11, NAVY, 1)).join('')}${[40, 50, 110, 120].map((x) => r(x - 3, 66, 6, 10, NAVY, 1) + r(x - 3, 82, 6, 10, NAVY, 1)).join('')}${[20, 28, 132, 140].map((x) => r(x - 2.5, 54, 5, 10, NAVY, 1) + r(x - 2.5, 74, 5, 10, NAVY, 1)).join('')}`,
  rzeszow: `${room}${cast(80, 66)}${r(28, 50, 104, 34, WHITE)}${shade('M122 50h10v34h-10z')}${p('M24 50l8-12h96l8 12z', RED)}${p('M10 98l8-20h124l8 20z', RED)}${shade('M142 78l8 20h-26l-2-20z')}${l('M16 84h128', PAPER, 1.6)}${[36, 48, 104, 116].map((x) => r(x, 56, 7, 11, NAVY, 1)).join('')}${r(66, 26, 28, 72, WHITE)}${shade('M86 26h8v72h-8z')}${c(80, 37, 6, GOLD)}${l('M80 33v4l3 2', INK, 1.5)}${p('M63 26c2-9 9-8 11-14h12c2 6 9 5 11 14z', NAVY)}${l('M80 12V3', INK, 2)}${p('M80 3h10l-3 3 3 3H80z', RED)}${p('M72 98V84a8 8 0 0 1 16 0v14z', INK)}${r(76, 54, 8, 13, NAVY, 1)}`,
  kielce: `${room}${cast(80, 62)}${r(30, 44, 100, 54, WHITE)}${shade('M120 44h10v54h-10z')}${p('M28 44l10-20h84l10 20z', RED)}${[18, 120].map((x) => r(x, 34, 22, 64, WHITE, 1) + shade(`M${x + 15} 34h7v64h-7z`) + p(`M${x - 2} 34l13-26 13 26z`, NAVY) + c(x + 11, 7, 2, GOLD) + [42, 58, 76].map((y) => r(x + 7, y, 8, 10, NAVY, 1)).join('')).join('')}${[47, 58, 102, 113].map((x) => r(x - 4, 52, 8, 11, NAVY, 1)).join('')}${r(40, 68, 80, 2.4, GOLD)}${[56, 72, 88, 104].map((x) => p(`M${x - 6} 98V82a6 6 0 0 1 12 0v16z`, INK)).join('')}${p('M68 44l12-15 12 15z', WHITE)}${c(80, 39, 2.6, GOLD)}${r(72, 50, 16, 14, GOLD, 1)}${r(74.5, 52.5, 11, 9, NAVY, 1)}`,
  olsztyn: `${room}${cast(80, 46)}${r(46, 30, 68, 68, RED)}${shade('M104 30h10v68h-10z')}${p('M44 30l8-6V14h10v6l8-8h20l8 8v-6h10v10l8 6z', RED)}${p('M42 32h76v-4H42z', NAVY)}${p('M66 98V74a14 14 0 0 1 28 0v24z', INK)}${p('M70 98V75a10 10 0 0 1 20 0v23z', GOLD)}${[54, 66, 86, 98].map((x) => [38, 52].map((y) => p(`M${x} ${y + 9}v-6a4 4 0 0 1 8 0v6z`, WHITE)).join('')).join('')}${p('M52 86V72a4 4 0 0 1 8 0v14zM100 86V72a4 4 0 0 1 8 0v14z', WHITE)}${r(76, 16, 8, 9, WHITE, 1)}`,
  opole: `${sun}${floor}${p('M-600 94h1360v40H-600z', BLUE)}${l('M22 106h24M72 113h28M118 105h18', WHITE, 2)}${p('M-600 86h1360v10H-600z', GREEN)}${r(82, 60, 56, 30, WHITE)}${p('M78 60l10-14h44l10 14z', RED)}${[90, 104, 118].map((x) => r(x, 68, 8, 11, NAVY, 1)).join('')}${r(46, 26, 32, 64, RED, 1)}${shade('M68 26h10v64H68z')}${p('M42 29V17h8v5h8v-5h8v5h8v-5h8v12z', RED)}${p('M50 22l12-19 12 19z', NAVY)}${l('M62 3v-5', INK, 1.6)}${[36, 52, 68].map((y) => p(`M58 ${y + 9}v-6a4 4 0 0 1 8 0v6z`, WHITE)).join('')}${r(44, 84, 36, 7, STEEL, 1)}${[26, 146].map((x) => l(`M${x} 90V74`, INK, 2.4) + c(x, 66, 11, GREEN)).join('')}`,
  radom: `${room}${cast(80, 58)}${r(24, 52, 112, 46, GOLD)}${shade('M126 52h10v46h-10z')}${r(20, 47, 120, 6, WHITE, 1)}${[30, 44, 102, 116].map((x) => p(`M${x} 74V64a5 5 0 0 1 10 0v10z`, NAVY) + p(`M${x} 98V84a5 5 0 0 1 10 0v14z`, INK)).join('')}${r(62, 24, 36, 74, GOLD)}${shade('M90 24h8v74h-8z')}${p('M59 25v-9h7v4h7v-4h14v4h7v-4h7v9z', WHITE)}${c(80, 38, 8, WHITE)}${l('M80 33v5l4 2', INK, 1.8)}${r(60, 50, 40, 3, WHITE)}${p('M70 72V62a10 10 0 0 1 20 0v10z', NAVY)}${p('M70 98V84a10 10 0 0 1 20 0v14z', INK)}${l('M80 16V3', INK, 2)}${r(80, 2, 13, 4, WHITE)}${r(80, 6, 13, 4, RED)}`,
  gorzow: `${room}${cast(82, 60)}${r(62, 54, 72, 44, RED)}${shade('M124 54h10v44h-10z')}${p('M58 54l12-24h56l12 24z', NAVY)}${[78, 96, 114].map((x) => p(`M${x - 5} 86V68a5 5 0 0 1 10 0v18z`, WHITE)).join('')}${[69, 87, 105, 123].map((x) => r(x - 2, 58, 4, 40, '#a8402a')).join('')}${r(30, 30, 34, 68, RED)}${shade('M54 30h10v68H54z')}${r(27, 26, 40, 5, WHITE, 1)}${p('M30 26c1-8 8-9 10-14h14c2 5 9 6 10 14z', NAVY)}${l('M47 12V2', GOLD, 2)}${c(47, 44, 7, WHITE)}${l('M47 40v4l3 2', INK, 1.6)}${p('M43 72V62a4 4 0 0 1 8 0v10z', WHITE)}${p('M39 98V86a8 8 0 0 1 16 0v12z', INK)}`,
  sciezki: `${sun}${floor}${tree(24, 98, 0.9)}${cast(84, 26)}${r(80, 12, 8, 86, '#8a5a35', 2)}${shade('M85 12h3v86h-3z')}${p('M52 20h58l11 9-11 9H52z', NAVY)}${p('M116 44H60l-11 9 11 9h56z', GOLD)}${p('M56 68h48l10 8.500-10 8.500H56z', RED)}${lines(62, 27.5, [36], 8, WHITE)}${lines(68, 51.5, [38], 8, INK)}${lines(64, 75, [30], 8, WHITE)}`,
  dzielnica: `${sun}${floor}${cast(80, 68)}${r(14, 52, 38, 46, WHITE)}${shade('M44 52h8v46h-8z')}${p('M9 54l24-20 24 20z', RED)}${r(27, 76, 12, 22, NAVY, 1)}${r(21, 60, 9, 9, BLUE, 1)}${r(36, 60, 9, 9, BLUE, 1)}${r(108, 40, 38, 58, PAPER)}${shade('M138 40h8v58h-8z')}${r(104, 35, 46, 6, NAVY, 1)}${[47, 62].map((y) => [114, 129].map((x) => r(x, y, 10, 9, GOLD, 1)).join('')).join('')}${r(121, 80, 12, 18, INK, 1)}${p('M80 98C64 74 56 64 56 48a24 24 0 0 1 48 0c0 16-8 26-24 50z', BLUE)}${shade('M80 98c16-24 24-34 24-50a24 24 0 0 0-17-23c8 26 4 50-7 73z')}${c(80, 48, 13, WHITE)}${tick(80, 48, 1.3, NAVY)}`,
  motocykl: `${sun}${floor}${cast(80, 60)}${[38, 122].map((x) => c(x, 80, 18, INK) + c(x, 80, 11, STEEL) + c(x, 80, 4, INK)).join('')}${l('M38 80l18-26M122 80L106 38', STEEL, 5)}${p('M46 60l12-10h46l8 12-16 20H66z', NAVY)}${p('M44 50c10-6 22-6 34-2l-2 9H50z', INK)}${p('M78 48c8-10 20-12 30-10l4 18-14 6H80z', WHITE)}${p('M80 54l31-4 1 6-14 6H80z', BLUE)}${p('M102 38l4-20 8 2 2 20z', PAPER)}${shade('M110 19l4 1 2 20h-4z')}${l('M100 34l-8-6', INK, 4)}${r(26, 40, 24, 14, WHITE, 3)}${r(26, 46, 24, 4, BLUE)}${c(116, 44, 5, GOLD)}${l('M32 40V26', STEEL, 2)}${r(28, 18, 8, 8, BLUE, 3)}${c(82, 74, 8, STEEL)}${l('M70 84h28', STEEL, 4)}`,
  pies: `${sun}${floor}${cast(80, 44)}${l('M112 88c16 2 22-8 18-20', '#8a5a35', 8)}${p('M58 98V62c0-10 8-16 20-16 24 0 38 20 38 52z', '#a86c3c')}${shade('M100 58c10 10 16 22 16 40H104c2-14 0-28-4-40z')}${p('M58 60h20l2 38H58z', '#c98a4c')}${p('M54 98c0-5 4-7 8-7h16v7z', '#8a5a35')}${p('M94 98c-2-12 4-20 12-20s14 8 14 20z', '#8a5a35')}${p('M52 14l2 18 14-6zM88 14l-2 18-14-6z', HAIR)}${p('M52 28c0-8 8-12 18-12s18 4 18 12c0 14-6 28-18 28S52 42 52 28z', '#a86c3c')}${p('M60 38c0-5 4-7 10-7s10 2 10 7c0 10-4 17-10 17s-10-7-10-17z', HAIR)}${p('M65 38h10l-5 6z', INK)}${c(62, 28, 2.4, INK)}${c(78, 28, 2.4, INK)}${c(62.8, 27.2, 0.8, WHITE)}${c(78.8, 27.2, 0.8, WHITE)}${p('M56 54c8 6 20 6 28 0l2 9c-10 6-22 6-32 0z', NAVY)}${p('M70 62l7 3v6c0 4-3 6-7 8-4-2-7-4-7-8v-6z', GOLD)}`,
  sledztwo: `${room}${cast(80, 64)}${r(14, 12, 132, 78, '#a8672f', 3)}${r(19, 17, 122, 68, '#d9a35f', 1)}${shade('M133 17h8v68h-8z')}${at(28, 24, r(0, 0, 26, 30, WHITE, 1) + r(3, 3, 20, 17, PAPER) + c(13, 9, 4, SKIN) + p('M5 20c0-8 16-8 16 0z', NAVY) + lines(5, 24, [16]))}${at(104, 26, r(0, 0, 28, 22, WHITE, 1) + r(3, 3, 22, 13, BLUE) + p('M3 16l8-8 5 5 4-3 5 6z', GREEN))}${at(66, 44, r(0, 0, 28, 34, PAPER, 1) + lines(4, 7, [20, 16, 20, 12], 6, STEEL))}${at(108, 58, r(0, 0, 22, 18, GOLD, 1) + lines(4, 5, [14, 9], 6, '#8a5a35'))}${l('M41 26l39 21 38-19M80 47l39 14', RED, 1.8)}${[
    [41, 26],
    [80, 47],
    [118, 28],
    [119, 61],
  ]
    .map(([x, y]) => c(x, y, 3, RED))
    .join(
      '',
    )}${l('M44 78l14 18', INK, 6)}${c(36, 68, 14, STEEL)}${c(36, 68, 10.5, WHITE)}${l('M29 66a8 8 0 0 1 6-6', PAPER, 2.4)}`,
  walizka: `${room}${cast(80, 60)}${p('M26 20h108a4 4 0 0 1 4 4v34H22V24a4 4 0 0 1 4-4z', NAVY)}${r(28, 26, 104, 32, INK, 2)}${at(40, 30, r(0, 0, 24, 24, WHITE, 1) + [9, 6, 3].map((q) => l(`M${12 - q} 19v-6a${q} ${q} 0 0 1 ${2 * q} 0v6`, NAVY, 1.6)).join(''))}${l('M78 32v20M78 32c-4 0-4-6 0-6s4 6 0 6', GOLD, 3)}${r(90, 32, 8, 20, PAPER, 2)}${r(90, 32, 8, 6, RED, 2)}${r(104, 32, 8, 20, PAPER, 2)}${r(104, 32, 8, 6, GREEN, 2)}${l('M121 34v18', STEEL, 3)}${r(118, 30, 6, 8, HAIR, 2)}${r(18, 58, 124, 40, NAVY, 4)}${shade('M130 58h8a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4h-8z')}${r(18, 58, 124, 5, STEEL)}${[40, 112].map((x) => r(x, 60, 10, 10, GOLD, 1)).join('')}${l('M66 74v-4h28v4', INK, 4)}${at(80, 98, p('M-12 0l5-18H7l5 18z', GOLD) + txt(0, -4, 11, '1'))}`,
  tarcza: `${room}${cast(80, 62)}${[
    [34, 0.86],
    [126, 0.86],
    [80, 1],
  ]
    .map(([x, k]) =>
      at(
        x,
        98,
        p('M-17-62a17 18 0 0 1 34 0v10h-34z', NAVY) +
          p('M-14-60a14 11 0 0 1 28 0v9h-28z', PAPER) +
          shade('M6-79a17 18 0 0 1 11 17v10H9z') +
          r(-22, -54, 44, 54, BLUE, 6) +
          r(-18, -50, 36, 46, '#a9cdf5', 4) +
          p('M-18-20l36-22v14L-18-6z', WHITE) +
          r(-15, -34, 30, 11, NAVY, 1.5) +
          lines(-10, -30, [20], 8, WHITE),
        k,
      ),
    )
    .join('')}`,
};
