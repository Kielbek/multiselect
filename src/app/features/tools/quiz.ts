import { Scene } from '../../shared/ui/scene.component';

export type Role = 'dzielnicowy' | 'drogowka' | 'pies' | 'kryminalny' | 'technik' | 'prewencja';

export interface RoleInfo {
  id: Role;
  name: string;
  art: Scene;
  /** Slug poradnika. */
  slug: string;
  why: string;
  /** Staż i szkolenie pilnuje test: muszą być takie same w poradniku o stanowiskach. */
  years: string;
  training: string;
  path: string;
}

export const ROLES: RoleInfo[] = [
  {
    id: 'dzielnicowy',
    name: 'Dzielnicowy',
    art: 'dzielnica',
    slug: 'jak-zostac-dzielnicowym',
    why: 'Lubisz ludzi, masz cierpliwość i chcesz widzieć efekty w jednym miejscu. Dzielnicowy ma swój rejon i zna jego mieszkańców.',
    years: '3 lata',
    training: 'podoficerskie',
    path: 'Najpierw patrol i służba w prewencji, potem własny rejon.',
  },
  {
    id: 'drogowka',
    name: 'Drogówka',
    art: 'motocykl',
    slug: 'jak-dostac-sie-do-drogowki',
    why: 'Ciągnie Cię do motoryzacji i wolisz być w ruchu niż za biurkiem. Drogówka kontroluje, mierzy prędkość i obsługuje wypadki.',
    years: '3 lata',
    training: 'podoficerskie',
    path: 'Przeniesienie po kilku latach, a czasem nabór prosto do wydziału.',
  },
  {
    id: 'pies',
    name: 'Przewodnik psa',
    art: 'pies',
    slug: 'przewodnik-psa-policyjnego',
    why: 'Masz cierpliwość do codziennego treningu i chcesz pracować ze zwierzęciem. Pies i przewodnik tropią, szukają i patrolują razem.',
    years: '3 lata',
    training: 'podoficerskie',
    path: 'Szkolenie podstawowe, adaptacja u przewodników i kurs w Sułkowicach.',
  },
  {
    id: 'kryminalny',
    name: 'Służba kryminalna',
    art: 'sledztwo',
    slug: 'jak-zostac-policjantem-kryminalnym',
    why: 'Lubisz łączyć fakty i nie odpuszczasz, dopóki sprawa się nie wyjaśni. Kryminalni szukają sprawców, a dochodzeniowcy zbierają dowody.',
    years: '3 lata',
    training: 'aspiranckie',
    path: 'Zwykle przez prewencję. Zdarzają się nabory dla osób po studiach.',
  },
  {
    id: 'technik',
    name: 'Technik kryminalistyki',
    art: 'walizka',
    slug: 'technik-kryminalistyki',
    why: 'Zauważasz szczegóły i wolisz dokładność od pośpiechu. Technik zabezpiecza ślady i dokumentuje miejsce zdarzenia.',
    years: '3 lata',
    training: 'aspiranckie',
    path: 'Kilka lat służby, a rzadziej nabór ekspertów do laboratorium.',
  },
  {
    id: 'prewencja',
    name: 'Oddział prewencji',
    art: 'tarcza',
    slug: 'oddzial-prewencji-policji',
    why: 'Najlepiej działasz w zespole i lubisz wysiłek. Oddział prewencji pilnuje porządku na meczach, koncertach i zgromadzeniach.',
    years: 'bez stażu',
    training: 'podstawowe',
    path: 'Trafiasz tam zaraz po szkoleniu podstawowym i możesz zostać.',
  },
];

export interface QuizQuestion {
  text: string;
  /** Pierwsze stanowisko dostaje 2 punkty, drugie 1. */
  options: { text: string; roles: [Role, Role] }[];
}

export const QUESTIONS: QuizQuestion[] = [
  {
    text: 'Jak ma wyglądać Twój dzień w pracy?',
    options: [
      { text: 'Dużo rozmów z ludźmi z okolicy', roles: ['dzielnicowy', 'kryminalny'] },
      { text: 'Cały czas w ruchu, najlepiej za kierownicą', roles: ['drogowka', 'prewencja'] },
      { text: 'Skupienie nad jedną rzeczą, aż będzie dobrze', roles: ['technik', 'kryminalny'] },
      { text: 'Wspólna akcja całą grupą', roles: ['prewencja', 'pies'] },
    ],
  },
  {
    text: 'Z kim wolisz pracować?',
    options: [
      { text: 'Z dużym, zgranym zespołem', roles: ['prewencja', 'drogowka'] },
      { text: 'Z psem', roles: ['pies', 'dzielnicowy'] },
      { text: 'Z jedną osobą przy trudnej sprawie', roles: ['kryminalny', 'technik'] },
      { text: 'Raczej samodzielnie, na swoim terenie', roles: ['dzielnicowy', 'technik'] },
    ],
  },
  {
    text: 'W czym najczęściej pomagasz znajomym?',
    options: [
      { text: 'Przy aucie albo motocyklu', roles: ['drogowka', 'technik'] },
      { text: 'Gdy trzeba kogoś pogodzić', roles: ['dzielnicowy', 'prewencja'] },
      { text: 'Gdy trzeba coś ustalić lub znaleźć', roles: ['kryminalny', 'pies'] },
      { text: 'Gdy potrzebna jest siła i kondycja', roles: ['prewencja', 'pies'] },
    ],
  },
  {
    text: 'Co najłatwiej Ci znieść?',
    options: [
      { text: 'Kilka godzin na mrozie i w deszczu', roles: ['drogowka', 'prewencja'] },
      { text: 'Codzienny trening, także w wolne dni', roles: ['pies', 'prewencja'] },
      { text: 'Dużo dokumentów i terminów', roles: ['kryminalny', 'dzielnicowy'] },
      { text: 'Sprawdzanie tego samego trzeci raz', roles: ['technik', 'kryminalny'] },
    ],
  },
  {
    text: 'Zgłoszenie: włamanie do sklepu. Co bierzesz na siebie?',
    options: [
      { text: 'Ślady i zdjęcia', roles: ['technik', 'kryminalny'] },
      { text: 'Rozmowy z sąsiadami', roles: ['dzielnicowy', 'kryminalny'] },
      { text: 'Trop, który prowadzi do lasu', roles: ['pies', 'technik'] },
      { text: 'Kontrolę aut na drodze wyjazdowej', roles: ['drogowka', 'prewencja'] },
    ],
  },
  {
    text: 'Które zajęcia w szkole były Ci najbliższe?',
    options: [
      { text: 'Wychowanie fizyczne', roles: ['prewencja', 'pies'] },
      { text: 'Biologia albo chemia', roles: ['technik', 'pies'] },
      { text: 'Historia albo wiedza o społeczeństwie', roles: ['kryminalny', 'dzielnicowy'] },
      { text: 'Technika i wszystko, co ma silnik', roles: ['drogowka', 'technik'] },
    ],
  },
  {
    text: 'Co da Ci największą satysfakcję?',
    options: [
      { text: 'Odnaleziona osoba, która zaginęła', roles: ['pies', 'dzielnicowy'] },
      { text: 'Zagadka, której nikt nie umiał rozwiązać', roles: ['kryminalny', 'technik'] },
      { text: 'Mecz, po którym tysiące ludzi spokojnie wraca', roles: ['prewencja', 'drogowka'] },
      { text: 'Mieszkaniec, który wraca z podziękowaniem', roles: ['dzielnicowy', 'drogowka'] },
    ],
  },
];

/** Stanowiska od najlepiej pasującego. Przy remisie wygrywa to częściej wybierane na pierwszym miejscu. */
export function rank(answers: readonly number[]): { role: RoleInfo; points: number }[] {
  const points = new Map<Role, number>();
  const first = new Map<Role, number>();
  answers.forEach((a, i) => {
    const [main, side] = QUESTIONS[i].options[a].roles;
    points.set(main, (points.get(main) ?? 0) + 2);
    points.set(side, (points.get(side) ?? 0) + 1);
    first.set(main, (first.get(main) ?? 0) + 1);
  });
  return ROLES.map((role) => ({ role, points: points.get(role.id) ?? 0 })).sort(
    (a, b) => b.points - a.points || (first.get(b.role.id) ?? 0) - (first.get(a.role.id) ?? 0),
  );
}

/** Zapisane odpowiedzi mogą być uszkodzone albo ze starszej wersji pytań. */
export function parseAnswers(raw: string | null): number[] {
  try {
    const a: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(a) &&
      a.length <= QUESTIONS.length &&
      a.every((x, i) => Number.isInteger(x) && !!QUESTIONS[i].options[x])
      ? a
      : [];
  } catch {
    return [];
  }
}
