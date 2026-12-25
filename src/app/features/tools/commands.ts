/** Jedna komenda, która sama prowadzi nabór. Dane są z poradnika o mieście i test pilnuje zgodności. */
export interface Command {
  id: string;
  /** Województwo albo obszar. */
  region: string;
  city: string;
  /** Miejsce nazwy na mapie. */
  at: [number, number];
  place: string;
  hours: [string, string][];
  phone?: string;
  email?: string;
  /** Lista ze zwykłego naboru w 2026 roku. */
  points?: { month: string; median: number; low: number };
  /** Świadczenie mieszkaniowe w tym mieście, zł miesięcznie. */
  housing: number;
  /** Co wyróżnia ten nabór. */
  tip: string;
}

export const COMMANDS: readonly Command[] = [
  {
    id: 'wroclaw',
    region: 'dolnośląskie',
    city: 'Wrocław',
    at: [85, 246],
    place: 'ul. Połbina 1',
    hours: [['Poniedziałek–piątek', '8.00–15.00']],
    points: { month: 'listopad', median: 125, low: 97 },
    housing: 1500,
    tip: 'Listy pojawiają się po każdym terminie. Środkowy wynik był zawsze podobny: 122–125 punktów.',
  },
  {
    id: 'bydgoszcz',
    region: 'kujawsko-pomorskie',
    city: 'Bydgoszcz',
    at: [171, 120],
    place: 'Kadry komend miejskich i powiatowych, nie Komenda Wojewódzka',
    hours: [],
    phone: '477 210 997',
    points: { month: 'grudzień', median: 136, low: 95 },
    housing: 1080,
    tip: 'Na każdej liście z 2026 roku było mniej osób niż wolnych miejsc.',
  },
  {
    id: 'lublin',
    region: 'lubelskie',
    city: 'Lublin',
    at: [347, 228],
    place: 'ul. Narutowicza 73, pokój 111D',
    hours: [
      ['Poniedziałek', '8.00–18.00'],
      ['Wtorek–piątek', '8.00–14.00'],
    ],
    email: 'sekcja.ds.doboru@lu.policja.gov.pl',
    points: { month: 'grudzień', median: 157, low: 111 },
    housing: 1170,
    tip: 'Dużo chętnych: w grudniu było 117 osób na 51 miejsc. Numer telefonu zależy od powiatu.',
  },
  {
    id: 'gorzow',
    region: 'lubuskie',
    city: 'Gorzów',
    at: [46, 170],
    place: 'ul. Kwiatowa 10',
    hours: [['Poniedziałek–piątek', '7.30–15.30']],
    phone: '47 791 12 61',
    email: 'dobor.kwp@go.policja.gov.pl',
    points: { month: 'lipiec', median: 116, low: 97 },
    housing: 1140,
    tip: 'Zapytaj, czy Twoja komenda przyjmuje podania. W 2026 roku dziewięć komend miało przerwę.',
  },
  {
    id: 'lodz',
    region: 'łódzkie',
    city: 'Łódź',
    at: [203, 214],
    place: 'ul. Pienista 71',
    hours: [
      ['Poniedziałek', '7.30–18.00'],
      ['Wtorek–piątek', '7.30–15.30'],
    ],
    phone: '47 841 39 13',
    email: 'dobor@ld.policja.gov.pl',
    points: { month: 'październik', median: 127, low: 97 },
    housing: 1200,
    tip: 'Próbny test sprawności jest w środy o 14.30. Umów się przez telefon.',
  },
  {
    id: 'krakow',
    region: 'małopolskie',
    city: 'Kraków',
    at: [241, 321],
    place: 'ul. Mogilska 109',
    hours: [
      ['Poniedziałek', '8.30–18.00'],
      ['Środa', '8.30–14.30'],
    ],
    phone: '47 83 54 068',
    points: { month: 'lipiec', median: 139, low: 102 },
    housing: 1500,
    tip: 'Kraków prosi też o aktualne CV.',
  },
  {
    id: 'radom',
    region: 'mazowieckie bez okolic Warszawy',
    city: 'Radom',
    at: [276, 224],
    place: 'ul. 11 Listopada 37/59',
    hours: [
      ['Wtorek', '7.30–18.00'],
      ['Pozostałe dni robocze', '7.30–15.30'],
    ],
    phone: '47 701 40 15',
    points: { month: 'lipiec', median: 125, low: 94 },
    housing: 1200,
    tip: 'Test wiedzy i test sprawności są tego samego dnia. Zanim przyjedziesz, umów termin.',
  },
  {
    id: 'warszawa',
    region: 'Warszawa i okolice',
    city: 'Warszawa',
    at: [269, 194],
    place: 'al. Jana Pawła II 27',
    hours: [
      ['Poniedziałek, środa', '8.00–18.00'],
      ['Wtorek, czwartek, piątek', '8.00–16.00'],
    ],
    phone: '47 72 324 51',
    housing: 1800,
    tip: 'Najpierw obsadzany jest oddział prewencji. Dodatek do mieszkania jest tu najwyższy w kraju.',
  },
  {
    id: 'opole',
    region: 'opolskie',
    city: 'Opole',
    at: [142, 275],
    place: 'ul. Leona Powolnego 3, pokój 5',
    hours: [['Poniedziałek–piątek', '7.30–15.30']],
    phone: '47 864 21 50',
    email: 'kandydaci@op.policja.gov.pl',
    points: { month: 'grudzień', median: 132, low: 107 },
    housing: 1140,
    tip: 'Jest już ogłoszenie na 2027 rok. Po umówieniu dokumenty przyjmą też do 17.00.',
  },
  {
    id: 'rzeszow',
    region: 'podkarpackie',
    city: 'Rzeszów',
    at: [324, 310],
    place: 'ul. Poniatowskiego 8, piętro 5',
    hours: [
      ['Poniedziałek', '8.00–18.00'],
      ['Środa–piątek', '8.00–14.00'],
    ],
    phone: '47 821 26 53',
    email: 'rekrutacja@rz.policja.gov.pl',
    points: { month: 'lipiec', median: 163, low: 156 },
    housing: 1170,
    tip: 'Najwyższe wyniki wśród sprawdzonych komend. We wtorek nie przyjmują dokumentów.',
  },
  {
    id: 'bialystok',
    region: 'podlaskie',
    city: 'Białystok',
    at: [341, 112],
    place: 'ul. Sienkiewicza 65',
    hours: [],
    phone: '47 711 22 54',
    email: 'dobor.wkis.kwp@bk.policja.gov.pl',
    points: { month: 'grudzień', median: 129, low: 96 },
    housing: 1080,
    tip: 'Test wiedzy i test sprawności są w dwóch turach: o 8.00 i o 11.00.',
  },
  {
    id: 'gdansk',
    region: 'pomorskie',
    city: 'Gdańsk',
    at: [154, 50],
    place: 'ul. Harfowa 60',
    hours: [
      ['Wtorek', '8.00–17.30'],
      ['Pozostałe dni robocze', '8.00–15.00'],
    ],
    phone: '47 741 55 00',
    email: 'dobor@gd.policja.gov.pl',
    housing: 1500,
    tip: 'Tydzień przed egzaminem możesz przyjść na próbny test sprawności.',
  },
  {
    id: 'katowice',
    region: 'śląskie',
    city: 'Katowice',
    at: [189, 303],
    place: 'Komenda Wojewódzka, ul. Lompy 19',
    hours: [],
    phone: '47 851 17 38',
    points: { month: 'kwiecień', median: 122, low: 97 },
    housing: 1200,
    tip: 'Dokumenty składasz osobiście, po umówieniu przez telefon. W kwietniu było więcej miejsc niż osób.',
  },
  {
    id: 'kielce',
    region: 'świętokrzyskie',
    city: 'Kielce',
    at: [260, 267],
    place: 'ul. Seminaryjska 12, pokój 15',
    hours: [
      ['Poniedziałek i wtorek', '9.00–13.00'],
      ['Pierwszy roboczy poniedziałek miesiąca', '12.00–20.00'],
    ],
    phone: '47 802 16 51',
    housing: 990,
    tip: 'Dokumenty przyjmują tylko w dwa dni tygodnia. Sprawdź godziny przed wyjazdem.',
  },
  {
    id: 'olsztyn',
    region: 'warmińsko-mazurskie',
    city: 'Olsztyn',
    at: [257, 68],
    place: 'al. Piłsudskiego 5',
    hours: [
      ['Poniedziałek', '8.30–17.30'],
      ['Wtorek–piątek', '8.30–14.30'],
    ],
    phone: '47 731 44 00',
    email: 'sekcja.doboru@ol.policja.gov.pl',
    points: { month: 'grudzień', median: 131, low: 99 },
    housing: 1080,
    tip: 'Dużo zależy od wybranej komendy. W Szczytnie było 7 osób na 1 miejsce, a w Ełku nikogo na 6.',
  },
  {
    id: 'poznan',
    region: 'wielkopolskie',
    city: 'Poznań',
    at: [120, 178],
    place: 'ul. Kochanowskiego 15',
    hours: [['Poniedziałek–piątek', '7.30–15.30']],
    phone: '47 77 128 15',
    email: 'dobor@po.policja.gov.pl',
    points: { month: 'wrzesień', median: 129, low: 98 },
    housing: 1260,
    tip: 'W poniedziałki o 16.00 są zajęcia przed testem sprawności, w tej samej hali co egzamin.',
  },
  {
    id: 'szczecin',
    region: 'zachodniopomorskie',
    city: 'Szczecin',
    at: [62, 88],
    place: 'ul. Małopolska 47, pokój nr 2',
    hours: [['Poniedziałek–piątek', '7.30–15.30']],
    phone: '47 781 20 00',
    email: 'dobor@sc.policja.gov.pl',
    points: { month: 'październik', median: 130, low: 120 },
    housing: 1290,
    tip: 'Możesz zapisać się na ćwiczenia na torze przed testem sprawności.',
  },
];

export const guidePath = (c: Command) =>
  `/poradniki/praca-w-policji-${c.id === 'gorzow' ? 'gorzow-wielkopolski' : c.id}`;
export const findCommand = (id: string | null | undefined) => COMMANDS.find((c) => c.id === id);

export type Order = 'region' | 'median' | 'housing';
/** Od najniższego wyniku albo od najwyższego dodatku. Komendy bez listy z punktami są na końcu. */
export function ordered(by: Order): Command[] {
  const list = [...COMMANDS];
  if (by === 'median')
    return list.sort((a, b) => (a.points?.median ?? 999) - (b.points?.median ?? 999));
  if (by === 'housing') return list.sort((a, b) => b.housing - a.housing);
  return list.sort((a, b) => a.region.localeCompare(b.region, 'pl'));
}
