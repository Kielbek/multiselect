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
  /** Codzienność, trudne strony i pierwszy ruch. Fakty muszą wynikać z poradnika o tym stanowisku. */
  day: string[];
  hard: string[];
  now: string;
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
    day: [
      'Obchód rejonu, głównie pieszo',
      'Rozmowy z mieszkańcami i szukanie rozwiązań',
      'Plan działania na pół roku dla jednego ważnego problemu',
    ],
    hard: [
      'Efekty przychodzą powoli',
      'Mało szybkich akcji i pościgów',
      'Rozmowy o przemocy w rodzinie',
    ],
    now: 'Ćwicz spokojną rozmowę z kimś, kto jest zdenerwowany. Przyda się też na rozmowie w naborze.',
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
    day: [
      'Kontrole kierowców i stanu pojazdów',
      'Mierzenie prędkości i sprawdzanie trzeźwości',
      'Obsługa wypadków i kierowanie ruchem',
    ],
    hard: [
      'Praca na drodze także w złą pogodę',
      'Widok wypadków',
      'Rozmowy ze zdenerwowanymi kierowcami',
    ],
    now: 'Zrób prawo jazdy kategorii B. W naborze do drogówki w Warszawie było konieczne, a kategoria A była mile widziana.',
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
    day: [
      'Patrole, tropienie albo szukanie zapachów',
      'Stałe ćwiczenia z psem',
      'Opieka nad psem także po służbie',
    ],
    hard: [
      'Miejsc jest mało i czasem trzeba czekać',
      'Pies zależy od Ciebie całą dobę',
      'Praca w złej pogodzie i na wysokości',
    ],
    now: 'Porozmawiaj z domownikami i sprawdź, czy masz miejsce dla dużego psa.',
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
    day: [
      'Szukanie sprawców i osób, które się ukrywają',
      'Przesłuchania i zbieranie dowodów',
      'Składanie faktów w jedną całość',
    ],
    hard: [
      'Praca w dzień i w nocy',
      'Dużo akt i terminów',
      'Zwykle najpierw kilka lat w prewencji',
    ],
    now: 'Rozważ studia. Nabór prosto do służby kryminalnej w Warszawie wymagał co najmniej licencjatu.',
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
    day: [
      'Szukanie i zabezpieczanie śladów',
      'Zdjęcia i filmy z miejsca zdarzenia',
      'Dokładny opis każdego znaleziska',
    ],
    hard: [
      'Udział w sekcjach zwłok',
      'Noce, pogoda i wyjazdy',
      'Pomyłka w opisie może zepsuć dowód',
    ],
    now: 'Ćwicz uwagę do szczegółów, na przykład na zadaniach z figurami.',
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
    day: [
      'Ochrona meczów, koncertów i zgromadzeń',
      'Patrole i wsparcie innych komend',
      'Pomoc po klęskach żywiołowych i awariach',
    ],
    hard: ['Noce i weekendy', 'Tłum i agresywne osoby', 'Możliwe wyjazdy do innych miast'],
    now: 'Zacznij od kondycji. Sprawdź, ile punktów dałby Ci dziś test sprawności.',
  },
];

export interface QuizQuestion {
  text: string;
  /** Pierwsze stanowisko dostaje 2 punkty, drugie 1. */
  options: { text: string; roles: [Role, Role] }[];
}

export const QUESTIONS: QuizQuestion[] = [
  {
    text: 'Jak ma wyglądać Twój zwykły dzień w pracy?',
    options: [
      { text: 'Chodzę po okolicy i rozmawiam z ludźmi', roles: ['dzielnicowy', 'kryminalny'] },
      { text: 'Cały czas jestem w trasie', roles: ['drogowka', 'pies'] },
      { text: 'Skupiam się na jednej rzeczy, aż będzie dobrze', roles: ['technik', 'kryminalny'] },
      { text: 'Działam razem z całą grupą', roles: ['prewencja', 'pies'] },
    ],
  },
  {
    text: 'Z kim wolisz pracować?',
    options: [
      { text: 'Z dużym, zgranym zespołem', roles: ['prewencja', 'drogowka'] },
      { text: 'Z psem', roles: ['pies', 'dzielnicowy'] },
      { text: 'Z jedną zaufaną osobą przy trudnej sprawie', roles: ['kryminalny', 'technik'] },
      { text: 'Raczej samodzielnie, na swoim terenie', roles: ['dzielnicowy', 'technik'] },
    ],
  },
  {
    text: 'Kiedy znajomi dzwonią po pomoc właśnie do Ciebie?',
    options: [
      { text: 'Gdy zepsuje się auto albo motocykl', roles: ['drogowka', 'technik'] },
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
    text: 'Czego wolisz w pracy uniknąć?',
    options: [
      { text: 'Siedzenia przy biurku', roles: ['prewencja', 'drogowka'] },
      { text: 'Hałasu i tłumu', roles: ['technik', 'dzielnicowy'] },
      { text: 'Czekania i nudy', roles: ['drogowka', 'kryminalny'] },
      { text: 'Ciągłej zmiany ludzi i miejsc', roles: ['dzielnicowy', 'pies'] },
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
    text: 'Masz wolną sobotę. Co wybierasz?',
    options: [
      { text: 'Długi spacer po lesie, najlepiej z psem', roles: ['pies', 'dzielnicowy'] },
      { text: 'Mecz albo sport ze znajomymi', roles: ['prewencja', 'drogowka'] },
      { text: 'Kryminał lub trudna łamigłówka', roles: ['kryminalny', 'technik'] },
      { text: 'Naprawianie albo sklejanie czegoś małego', roles: ['technik', 'drogowka'] },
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

/** Odpowiedzi, które dały stanowisku punkty, z pytaniami. Najpierw te najmocniejsze. */
export function reasons(answers: readonly number[], role: Role): { ask: string; text: string }[] {
  const picked = answers.map((a, i) => ({ ask: QUESTIONS[i].text, ...QUESTIONS[i].options[a] }));
  return [0, 1].flatMap((n) =>
    picked.filter((o) => o.roles[n] === role).map(({ ask, text }) => ({ ask, text })),
  );
}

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
