/**
 * Punkty w naborze do Policji. Rozporządzenie MSWiA z 14 lutego 2025 r. (Dz.U. poz. 248):
 * próby sprawności w załączniku nr 2, preferencje w załączniku nr 8.
 */
export interface Trial {
  id: 'throw' | 'situps' | 'turns' | 'poles';
  name: string;
  /** Nagłówek w tabeli norm. */
  short: string;
  unit: string;
  /** Bieg na czas: im mniej, tym lepiej. */
  lowerIsBetter?: boolean;
  step: number;
  /** Granica wyniku i punkty, od najlepszego. */
  norms: readonly (readonly [limit: number, points: number])[];
}

export const TRIALS: readonly Trial[] = [
  {
    id: 'throw',
    name: 'Rzut piłką lekarską 3 kg',
    short: 'Rzut (m)',
    unit: 'm',
    step: 0.5,
    norms: [
      [10.5, 15],
      [10, 14],
      [9, 13],
      [8, 12],
      [7, 11],
      [6, 10],
      [5, 9],
      [4.5, 8],
    ],
  },
  {
    id: 'situps',
    name: 'Siady z leżenia, 30 sekund',
    short: 'Siady',
    unit: 'razy',
    step: 1,
    norms: [
      [29, 15],
      [27, 14],
      [25, 13],
      [23, 12],
      [21, 11],
      [19, 10],
      [17, 9],
      [14, 8],
    ],
  },
  {
    id: 'turns',
    name: 'Bieg ze zmianą kierunku',
    short: 'Zmiana kierunku (s)',
    unit: 's',
    lowerIsBetter: true,
    step: 0.1,
    norms: [
      [25, 15],
      [26, 14],
      [27, 13],
      [28, 12],
      [29, 11],
      [30, 10],
      [31, 9],
      [33, 8],
    ],
  },
  {
    id: 'poles',
    name: 'Bieg z obieganiem stojaków, 90 sekund',
    short: 'Stojaki',
    unit: 'razy',
    step: 1,
    norms: [
      [27, 15],
      [26, 14],
      [25, 13],
      [24, 12],
      [23, 11],
      [22, 10],
      [21, 9],
      [19, 8],
    ],
  },
];

export const MAX = { knowledge: 40, fitness: 60, interview: 60 } as const;
export const FITNESS_PASS = 32;
export const INTERVIEW_PASS = 36;

const reaches = (t: Trial, value: number, limit: number) =>
  t.lowerIsBetter ? value <= limit : value >= limit;

export const trialPoints = (t: Trial, value: number): number =>
  t.norms.find(([limit]) => reaches(t, value, limit))?.[1] ?? 0;

/** Najbliższy wynik, który daje więcej punktów. null, gdy jest już maksimum. */
export function nextNorm(t: Trial, value: number): { limit: number; points: number } | null {
  const better = t.norms.filter(([limit]) => !reaches(t, value, limit)).at(-1);
  return better ? { limit: better[0], points: better[1] } : null;
}

/** Zakresy do tabeli norm, zapisane tak jak w rozporządzeniu. */
export function normRows(t: Trial): { range: string; points: number }[] {
  const f = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
  const step = t.lowerIsBetter ? -t.step : t.step;
  const rows = t.norms.map(([limit, points], i) => {
    if (i === 0) return { range: `${f(limit)} i ${t.lowerIsBetter ? 'mniej' : 'więcej'}`, points };
    const top = t.norms[i - 1][0] - step;
    // Rzut mierzy się co pół metra, a tabela podaje najniższą odległość.
    const range =
      top === limit || t.id === 'throw'
        ? f(limit)
        : t.lowerIsBetter
          ? `${f(top)}–${f(limit)}`
          : `${f(limit)}–${f(top)}`;
    return { range, points };
  });
  const worst = t.norms.at(-1)![0] - step;
  return [...rows, { range: `${f(worst)} i ${t.lowerIsBetter ? 'więcej' : 'mniej'}`, points: 0 }];
}

export const EDUCATION = [
  { id: 'none', name: 'Średnie lub inne', points: 0 },
  { id: 'police-class', name: 'Średnie, klasa o profilu policyjnym', points: 7 },
  { id: 'bachelor', name: 'Licencjat lub inżynier', points: 7 },
  { id: 'master', name: 'Magister lub magister inżynier', points: 8 },
  { id: 'it', name: 'Studia informatyczne z zakresu wymienionego w przepisach', points: 10 },
] as const;

export const SKILLS = [
  { id: 'medic', name: 'Ratownik, ratownik medyczny lub pielęgniarka systemu', points: 6 },
  { id: 'underwater', name: 'Uprawnienia do prac podwodnych', points: 6 },
  { id: 'a', name: 'Prawo jazdy kat. A', points: 5 },
  { id: 'c', name: 'Prawo jazdy kat. C', points: 5 },
  { id: 'ce', name: 'Prawo jazdy kat. C+E', points: 5 },
  { id: 'mountain', name: 'Ratownik górski', points: 5 },
  { id: 'water', name: 'Ratownik wodny', points: 5 },
  { id: 'boat', name: 'Prowadzenie jachtów żaglowych lub motorowych', points: 5 },
  {
    id: 'coach',
    name: 'Instruktor sportów walki, strzelectwa, ratownictwa wodnego, nurkowania lub sportów motorowodnych',
    points: 4,
  },
  { id: 'lang1', name: 'Język obcy, co najmniej B2', points: 4 },
  { id: 'lang2', name: 'Drugi język obcy, co najmniej B2', points: 2 },
] as const;
