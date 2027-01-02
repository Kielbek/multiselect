import { Rng, shuffle } from './sampling';

export type AreaId = 'motivation' | 'talk' | 'people' | 'self';

export interface InterviewQuestion {
  text: string;
  /** Dopytanie, które pada po pierwszej odpowiedzi. */
  followUp: string;
}

export interface Criterion {
  id: string;
  name: string;
  /** O co warto zapytać siebie przy ocenie. */
  check: string;
  /** Ćwiczenie, gdy to kryterium wypada najsłabiej. */
  exercise: string;
}

export interface InterviewArea {
  id: AreaId;
  name: string;
  criteria: Criterion[];
  questions: InterviewQuestion[];
  /** Ile pytań z obszaru trafia do pełnej rozmowy. */
  full: number;
}

/**
 * Obszary i kryteria według załącznika nr 5 do rozporządzenia MSWiA (Dz.U. 2025 poz. 248).
 * Pytania i ćwiczenia są nasze. Nie pochodzą z prawdziwych rozmów.
 */
export const INTERVIEW_AREAS: readonly InterviewArea[] = [
  {
    id: 'motivation',
    name: 'Motywacja do służby',
    full: 5,
    criteria: [
      {
        id: 'reason',
        name: 'Powód oparty na Twoich umiejętnościach i doświadczeniu',
        check: 'Czy padł konkretny fakt z pracy, szkoły lub sportu?',
        exercise:
          'Dokończ trzy razy zdanie „Policja, bo umiem…” i do każdej wersji dodaj jedno zdarzenie.',
      },
      {
        id: 'strengths',
        name: 'Mocne i słabe strony',
        check: 'Czy słaba strona była prawdziwa i czy wiadomo, co z nią robisz?',
        exercise:
          'Zapytaj dwie bliskie osoby o jedną Twoją wadę. Wybierz tę, nad którą naprawdę pracujesz.',
      },
      {
        id: 'risks',
        name: 'Ocena zagrożeń i obciążeń służby',
        check: 'Czy padło konkretne obciążenie i Twój sposób na nie?',
        exercise:
          'Wypisz trzy trudne strony służby. Przy każdej dopisz, co to zmieni w Twoim domu i jak sobie poradzisz.',
      },
      {
        id: 'growth',
        name: 'Chęć rozwoju i podnoszenia kwalifikacji',
        check: 'Czy było wiadomo, czego i kiedy chcesz się nauczyć?',
        exercise:
          'Wybierz jeden kurs lub specjalizację i sprawdź, jakie warunki trzeba spełnić, żeby tam trafić.',
      },
      {
        id: 'expectations',
        name: 'Oczekiwania wobec swojej roli',
        check: 'Czy oczekiwania pasują do pierwszych lat służby?',
        exercise:
          'Przeczytaj, jak wygląda szkolenie podstawowe i służba w patrolu. Porównaj to ze swoimi planami.',
      },
    ],
    questions: [
      {
        text: 'Dlaczego chcesz służyć w Policji?',
        followUp: 'Te same powody pasują do straży pożarnej. Dlaczego więc Policja?',
      },
      {
        text: 'Co z Twojej pracy, szkoły lub sportu przyda się w patrolu?',
        followUp: 'Podaj jedną sytuację, w której to zadziałało.',
      },
      {
        text: 'Kiedy pojawiła się myśl o Policji i co od tego czasu zrobiłeś lub zrobiłaś?',
        followUp: 'Dlaczego zgłaszasz się właśnie teraz?',
      },
      {
        text: 'Jaka jest Twoja mocna strona, która pomoże w służbie?',
        followUp: 'Kiedy ta cecha Ci zaszkodziła?',
      },
      {
        text: 'Jaka słaba strona może Ci przeszkadzać w tej pracy?',
        followUp: 'Co zmieniło się w tej sprawie przez ostatni rok?',
      },
      {
        text: 'Za co skrytykował Cię ostatnio ktoś, kogo zdanie się dla Ciebie liczy?',
        followUp: 'Czy ta osoba miała rację?',
      },
      {
        text: 'Co będzie dla Ciebie najtrudniejsze w pierwszym roku służby?',
        followUp: 'Skąd wiesz, że sobie z tym poradzisz?',
      },
      {
        text: 'Służba to też noce, święta i weekendy. Jak to zmieni Twoje życie?',
        followUp: 'Co mówią o tym Twoi bliscy?',
      },
      {
        text: 'Jak odpoczywasz po dniu, który Cię mocno obciążył?',
        followUp: 'A jeśli trudne dni będą trzy z rzędu?',
      },
      {
        text: 'Gdzie widzisz siebie w Policji za pięć lat?',
        followUp: 'Co zrobisz, jeśli nie będzie tam wolnego miejsca?',
      },
      {
        text: 'Czego nauczyłeś lub nauczyłaś się w ostatnim roku z własnej woli?',
        followUp: 'Jak wykorzystasz to w służbie?',
      },
      {
        text: 'Czego oczekujesz od służby w Policji?',
        followUp: 'A czego Policja może oczekiwać od Ciebie?',
      },
      {
        text: 'Jak wyobrażasz sobie zwykły dzień w patrolu?',
        followUp: 'Która część tego dnia będzie dla Ciebie najmniej ciekawa?',
      },
      {
        text: 'Co zrobisz, jeśli trafisz do innej jednostki niż ta, o której marzysz?',
        followUp: 'Jak długo możesz na nią poczekać?',
      },
    ],
  },
  {
    id: 'talk',
    name: 'Komunikowanie się',
    full: 2,
    criteria: [
      {
        id: 'clear',
        name: 'Jasne i zrozumiałe wypowiedzi',
        check: 'Czy pierwsze zdanie było już odpowiedzią na pytanie?',
        exercise:
          'Odpowiedz na trzy pytania, każde w czterech zdaniach. Pierwsze zdanie ma być odpowiedzią.',
      },
      {
        id: 'logic',
        name: 'Logiczne argumenty i pełne odpowiedzi',
        check: 'Czy po każdym „uważam, że” pojawiło się „bo”?',
        exercise:
          'Wybierz temat i podaj dwa argumenty za oraz jeden przeciw. Zakończ własnym wnioskiem.',
      },
      {
        id: 'voice',
        name: 'Pewność, ton, tempo i głośność',
        check: 'Czy głos był równy, a tempo spokojne?',
        exercise:
          'Nagraj minutę wypowiedzi telefonem. Odsłuchaj i policz miejsca, w których głos cichnie.',
      },
      {
        id: 'calm',
        name: 'Spokój i panowanie nad stresem',
        check: 'Czy trudne dopytanie nie zmieniło Twojego zachowania?',
        exercise:
          'Poproś kogoś, żeby przerywał Ci dopytaniami. Przed każdą odpowiedzią zrób jeden spokojny oddech.',
      },
    ],
    questions: [
      {
        text: 'Wyjaśnij w trzech zdaniach, czym zajmuje się dzielnicowy.',
        followUp: 'Powiedz to samo tak, żeby zrozumiało dziesięcioletnie dziecko.',
      },
      {
        text: 'Sąsiad słucha głośnej muzyki o północy. Przekonaj go, żeby ją ściszył.',
        followUp: 'Odpowiada, że jest u siebie i może robić, co chce. Co mówisz?',
      },
      {
        text: 'Opowiedz o sobie w dwie minuty.',
        followUp: 'Która z tych rzeczy najbardziej przyda się w służbie?',
      },
      {
        text: 'Opisz sytuację, w której trzeba było przekazać komuś złą wiadomość.',
        followUp: 'Co dziś można by powiedzieć inaczej?',
      },
      {
        text: 'Czy w centrum miasta powinno być więcej kamer? Podaj swoje zdanie i argumenty.',
        followUp: 'Podaj najmocniejszy argument przeciwko swojemu zdaniu.',
      },
      {
        text: 'Opowiedz o chwili, w której stres był naprawdę duży.',
        followUp: 'Po czym inni mogli poznać, że się denerwujesz?',
      },
    ],
  },
  {
    id: 'people',
    name: 'Postawa wobec ludzi',
    full: 4,
    criteria: [
      {
        id: 'empathy',
        name: 'Liczenie się z uczuciami i zdaniem innych',
        check: 'Czy było słychać, co czuła lub myślała druga osoba?',
        exercise: 'Opowiedz swój ostatni spór z punktu widzenia drugiej strony.',
      },
      {
        id: 'team',
        name: 'Współpraca, inicjatywa i aktywność',
        check: 'Czy wiadomo, co zrobiła grupa, a co konkretnie Ty?',
        exercise:
          'Opisz jedno wspólne zadanie. Oddziel zdania z „my” od zdań z „ja” i sprawdź, czy masz oba rodzaje.',
      },
      {
        id: 'tolerance',
        name: 'Otwartość i tolerancja',
        check: 'Czy padł przykład kontaktu z kimś, kto żyje inaczej niż Ty?',
        exercise:
          'Przypomnij sobie osobę, o której zmieniłeś lub zmieniłaś zdanie. Powiedz, co na to wpłynęło.',
      },
      {
        id: 'ethics',
        name: 'Szacunek, zasady etyczne i normy',
        check: 'Czy było jasne, czego nie zrobisz nawet pod naciskiem?',
        exercise:
          'Przeczytaj zasady etyki zawodowej policjanta. Do dwóch z nich dobierz przykład ze zwykłego życia.',
      },
    ],
    questions: [
      {
        text: 'Opowiedz o konflikcie, który udało Ci się uspokoić.',
        followUp: 'Co w tym sporze było Twoją winą?',
      },
      {
        text: 'Kiedy zmieniasz zdanie pod wpływem kogoś innego?',
        followUp: 'Podaj ostatni taki przypadek.',
      },
      {
        text: 'Ktoś płacze i nie chce z Tobą rozmawiać. Co robisz?',
        followUp: 'Mija dziesięć minut i nic się nie zmienia. Co teraz?',
      },
      {
        text: 'Opisz zadanie, które grupa wykonała źle. Jaka była w tym Twoja część?',
        followUp: 'Jak zachowała się reszta grupy?',
      },
      {
        text: 'Przełożony wydaje polecenie, które uważasz za mało sensowne. Co robisz?',
        followUp: 'A jeśli uważasz, że jest niezgodne z prawem?',
      },
      {
        text: 'W zespole pojawia się nowa osoba i słabo sobie radzi. Jak się zachowasz?',
        followUp: 'Co, jeśli odrzuci Twoją pomoc?',
      },
      {
        text: 'Masz pomóc osobie, której poglądy bardzo Ci się nie podobają. Jak to robisz?',
        followUp: 'Co, jeśli zacznie Cię obrażać?',
      },
      {
        text: 'Opowiedz o kimś, kto wychował się w innej kulturze lub środowisku niż Ty.',
        followUp: 'Co było dla Ciebie trudne w tym kontakcie?',
      },
      {
        text: 'Osoba, z którą pracujesz, zrobiła coś nieuczciwego. Co robisz?',
        followUp: 'To Twój dobry znajomy i prosi o milczenie. Czy coś to zmienia?',
      },
      {
        text: 'Opowiedz o błędzie, do którego trudno było Ci się przyznać.',
        followUp: 'Kto się o nim dowiedział i od kogo?',
      },
      {
        text: 'Ktoś proponuje Ci pieniądze za przymknięcie oka. Co robisz?',
        followUp: 'A jeśli to tylko kawa w podziękowaniu?',
      },
    ],
  },
  {
    id: 'self',
    name: 'Autoprezentacja',
    full: 1,
    criteria: [
      {
        id: 'prepared',
        name: 'Przygotowanie do rozmowy',
        check: 'Czy umiesz powiedzieć coś konkretnego o swojej komendzie i szkoleniu?',
        exercise:
          'Przeczytaj stronę swojej komendy. Zapisz trzy fakty i jedno pytanie, które chcesz zadać.',
      },
      {
        id: 'look',
        name: 'Wygląd odpowiedni do sytuacji',
        check: 'Czy ubranie na prawdziwą rozmowę jest już wybrane, czyste i wygodne?',
        exercise: 'Zrób następną próbę w tym samym ubraniu, w którym pójdziesz na rozmowę.',
      },
    ],
    questions: [
      {
        text: 'Dlaczego wybierasz właśnie tę jednostkę?',
        followUp: 'Co wiesz o terenie, na którym działa?',
      },
      {
        text: 'Co wiesz o szkoleniu podstawowym?',
        followUp: 'Która jego część będzie dla Ciebie najtrudniejsza?',
      },
      {
        text: 'Jak wyglądały Twoje przygotowania do tego naboru?',
        followUp: 'Co zrobisz, jeśli tym razem się nie uda?',
      },
      {
        text: 'O co chcesz nas zapytać?',
        followUp: 'Dlaczego to jest dla Ciebie ważne?',
      },
    ],
  },
];

export const CRITERIA: readonly Criterion[] = INTERVIEW_AREAS.flatMap((a) => a.criteria);
export const INTERVIEW_MIN = 36;
export const INTERVIEW_MAX = CRITERIA.length * 4;

/** Nasze opisy ocen. Rozporządzenie podaje tylko skalę od 1 do 4. */
export const GRADES = [
  { value: 1, label: 'Zabrakło' },
  { value: 2, label: 'Słabo' },
  { value: 3, label: 'Dobrze' },
  { value: 4, label: 'Bardzo dobrze' },
] as const;

export type Grades = Record<string, number>;
export interface InterviewResult {
  date: string;
  grades: Grades;
}
export type DrawnQuestion = InterviewQuestion & { area: string };

/** Pytania do próby: w krótkiej po jednym z każdego obszaru, w pełnej według `full`. */
export function drawInterview(
  mode: 'full' | 'short',
  used: readonly string[] = [],
  rng?: Rng,
): DrawnQuestion[] {
  return INTERVIEW_AREAS.flatMap((area) => {
    const mixed = shuffle(area.questions, rng);
    // Najpierw pytania, których nie było w poprzedniej próbie.
    const ordered = [
      ...mixed.filter((q) => !used.includes(q.text)),
      ...mixed.filter((q) => used.includes(q.text)),
    ];
    return ordered
      .slice(0, mode === 'full' ? area.full : 1)
      .map((q) => ({ ...q, area: area.name }));
  });
}

export function areaPoints(area: InterviewArea, grades: Grades): number {
  return area.criteria.reduce((sum, c) => sum + (grades[c.id] ?? 0), 0);
}

export function interviewPoints(grades: Grades): number {
  return CRITERIA.reduce((sum, c) => sum + (grades[c.id] ?? 0), 0);
}

/** Najsłabiej ocenione kryteria. Bardzo dobrych ocen nie ma po co ćwiczyć. */
export function weakest(grades: Grades, count = 3): Criterion[] {
  return [...CRITERIA]
    .filter((c) => (grades[c.id] ?? 0) < 4)
    .sort((a, b) => (grades[a.id] ?? 0) - (grades[b.id] ?? 0))
    .slice(0, count);
}

export function isResults(v: unknown): v is InterviewResult[] {
  return (
    Array.isArray(v) &&
    v.every(
      (r) =>
        typeof r?.date === 'string' &&
        CRITERIA.every((c) => [1, 2, 3, 4].includes(r.grades?.[c.id] as number)),
    )
  );
}
