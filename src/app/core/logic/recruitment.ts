import { addDays, daysBetween } from './study';

export type StepId =
  'documents' | 'knowledge' | 'fitness' | 'interview' | 'psych' | 'medical' | 'clearance';
export type StepResult = 'ok' | 'fail';

export interface StepState {
  /** RRRR-MM-DD */
  date?: string;
  /** GG:MM */
  time?: string;
  result?: StepResult;
  /** Dzień wskazany w piśmie o odstąpieniu od postępowania. */
  letter?: string;
}
export interface Recruitment {
  steps: Partial<Record<StepId, StepState>>;
  /** Dokumenty, które kandydat już ma. */
  docs: string[];
  /** Wybrana komenda z mapy. */
  command?: string;
}

interface Wait {
  days?: number;
  months?: number;
}
export interface Step {
  id: StepId;
  name: string;
  /** Co się tam dzieje i o czym pamiętać. */
  note: string;
  bring?: string;
  guide?: { path: string; label: string };
  /** Brak oznacza, że etapu nie da się oblać. */
  retry?: Wait;
}

/** Etapy z art. 25 ustawy o Policji i terminy z § 60 rozporządzenia (Dz.U. 2025 poz. 248). */
export const STEPS: readonly Step[] = [
  {
    id: 'documents',
    name: 'Złożenie dokumentów',
    note: 'Do kopii dołącz oryginały do wglądu. Kopię kwestionariusza zostaw sobie.',
    guide: { path: '/poradniki/dokumenty-do-policji', label: 'Lista i kwestionariusz' },
  },
  {
    id: 'knowledge',
    name: 'Test wiedzy',
    note: '40 pytań w 40 minut. Nie ma progu, ale każdy punkt liczy się do rankingu.',
    bring: 'dokument tożsamości',
    guide: { path: '/poradniki/test-wiedzy-do-policji', label: 'Test wiedzy' },
  },
  {
    id: 'fitness',
    name: 'Test sprawności',
    note: 'Zwykle tego samego dnia co test wiedzy. Trzeba zaliczyć każdą z czterech prób.',
    bring: 'dokument tożsamości, strój i buty sportowe',
    guide: { path: '/poradniki/test-sprawnosci-fizycznej-policja', label: 'Normy i punkty' },
    retry: { days: 14 },
  },
  {
    id: 'psych',
    name: 'Badanie psychologiczne',
    note: 'Test na komputerze i rozmowa z psychologiem. Zarezerwuj cały dzień.',
    bring: 'dowód osobisty, długopis, jedzenie i picie',
    guide: { path: '/poradniki/test-multiselect-policja', label: 'Test MultiSelect' },
    retry: { months: 4 },
  },
  {
    id: 'interview',
    name: 'Rozmowa kwalifikacyjna',
    note: 'Do zaliczenia potrzebujesz 36 z 60 punktów.',
    bring: 'dokument tożsamości',
    guide: { path: '/poradniki/rozmowa-kwalifikacyjna-policja', label: 'Za co są punkty' },
    retry: { days: 14 },
  },
  {
    id: 'medical',
    name: 'Komisja lekarska',
    note: 'Ocenia, czy stan zdrowia pozwala na służbę. Zabierz to, co jest w wezwaniu.',
    guide: { path: '/poradniki/komisja-lekarska-do-policji', label: 'Wzrok, waga, tatuaże' },
    retry: { months: 4 },
  },
  {
    id: 'clearance',
    name: 'Sprawdzenie danych',
    note: 'Policja sprawdza kwestionariusz i w razie potrzeby dostęp do informacji niejawnych.',
    retry: { months: 12 },
  },
];

/** § 6 ust. 2 pkt 5 rozporządzenia. */
export const DOCUMENTS = [
  { id: 'podanie', name: 'Podanie o przyjęcie do służby' },
  { id: 'kwestionariusz', name: 'Wypełniony kwestionariusz osobowy' },
  { id: 'wyksztalcenie', name: 'Kopie świadectw i dyplomów' },
  {
    id: 'praca',
    name: 'Kopie świadectw pracy lub służby',
    when: 'jeśli już pracujesz lub służysz',
  },
  {
    id: 'wojsko',
    name: 'Kopia książeczki wojskowej lub innego dokumentu z wojska',
    when: 'jeśli jesteś w ewidencji wojskowej',
  },
  { id: 'niejawne', name: 'Kopia poświadczenia bezpieczeństwa', when: 'jeśli je masz' },
] as const;

/** Terminy przyjęć do służby z praca.policja.pl/pwp. Sprawdzone 25.12.2026. */
const INTAKES = ['2026-12-30', '2027-06-15', '2027-09-29', '2027-12-30'];
export const nextIntakes = (today: string): string[] => INTAKES.filter((d) => d >= today);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (v: unknown) =>
  v === undefined || (typeof v === 'string' && DAY.test(v) && !Number.isNaN(Date.parse(v)));

export function isRecruitment(v: unknown): boolean {
  const r = v as Recruitment | null;
  return (
    !!r &&
    Array.isArray(r.docs) &&
    (r.command === undefined || typeof r.command === 'string') &&
    typeof r.steps === 'object' &&
    r.steps !== null &&
    Object.values(r.steps).every((s) => !!s && isDay(s.date) && isDay(s.letter))
  );
}

/** Ten sam dzień po n miesiącach, a gdy go nie ma, ostatni dzień miesiąca. */
export function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0));
  last.setUTCDate(Math.min(d, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}
/** Pierwszy dzień po upływie terminu. */
const after = (day: string, w: Wait) =>
  addDays(w.months ? addMonths(day, w.months) : addDays(day, w.days ?? 0), 1);

/** Kiedy najwcześniej można wrócić po niezaliczonym etapie. */
export function retryDates(
  step: Step,
  state: StepState,
): { apply: string; exam: string | null } | null {
  if (state.result !== 'fail' || !step.retry || !state.letter) return null;
  return {
    apply: after(state.letter, step.retry),
    // Samo badanie psychologiczne ma osobny, dłuższy termin liczony od poprzedniego badania.
    exam: step.id === 'psych' && state.date ? after(state.date, { months: 6 }) : null,
  };
}

export interface Upcoming {
  step: Step;
  date: string;
  time?: string;
  days: number;
}
/** Terminy od dziś, po kolei. */
export function upcoming(r: Recruitment, today: string): Upcoming[] {
  return STEPS.flatMap((step) => {
    const s = r.steps[step.id];
    return s?.date && !s.result && s.date >= today
      ? [{ step, date: s.date, time: s.time, days: daysBetween(today, s.date) }]
      : [];
  }).sort((a, b) => `${a.date}${a.time ?? ''}`.localeCompare(`${b.date}${b.time ?? ''}`));
}

const text = (v: string) => v.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

/** Linie dłuższe niż 75 bajtów trzeba łamać (RFC 5545). */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = '';
  let size = 0;
  for (const c of line) {
    const n = enc.encode(c).length;
    if (size + n > 74) {
      out += '\r\n ';
      size = 1;
    }
    out += c;
    size += n;
  }
  return out;
}

/** Plik kalendarza z przypomnieniem dzień wcześniej. Godziny są czasem lokalnym. */
export function toCalendar(events: readonly Upcoming[], now: Date): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KursDoPolicji.pl//Rekrutacja//PL'];
  for (const e of events) {
    const day = e.date.replaceAll('-', '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.step.id}@kursdopolicji.pl`,
      `DTSTAMP:${stamp}`,
      ...(e.time
        ? [`DTSTART:${day}T${e.time.replace(':', '')}00`, 'DURATION:PT2H']
        : [`DTSTART;VALUE=DATE:${day}`]),
      `SUMMARY:${text(`Policja: ${e.step.name}`)}`,
      `DESCRIPTION:${text([e.step.note, e.step.bring ? `Zabierz: ${e.step.bring}.` : ''].join('\n').trim())}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${text(`Jutro: ${e.step.name}`)}`,
      e.time ? 'TRIGGER:-P1D' : 'TRIGGER:-PT12H',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
