/** Kalendarz miesiąca. Dni to napisy RRRR-MM-DD, liczone w UTC, żeby zmiana czasu ich nie przesunęła. */
const at = (day: string) => new Date(`${day}T00:00:00Z`);
const key = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(day: string, n: number): string {
  const d = at(day);
  d.setUTCDate(d.getUTCDate() + n);
  return key(d);
}

/** Ten sam dzień innego miesiąca, a gdy go nie ma, ostatni dzień: 31 stycznia → 28 lutego. */
export function addMonths(day: string, n: number): string {
  const d = at(`${day.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(+day.slice(8), last));
  return key(d);
}

/** Pełne tygodnie od poniedziałku. `null` to dzień spoza miesiąca. */
export function monthWeeks(day: string): (string | null)[][] {
  const month = day.slice(0, 7);
  const first = `${month}-01`;
  let d = addDays(first, -((at(first).getUTCDay() + 6) % 7));
  const weeks: (string | null)[][] = [];
  do {
    const start = d;
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const x = addDays(start, i);
        return x.startsWith(month) ? x : null;
      }),
    );
    d = addDays(d, 7);
  } while (d.startsWith(month));
  return weeks;
}

const MONTH = new Intl.DateTimeFormat('pl', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const FULL = new Intl.DateTimeFormat('pl', { dateStyle: 'full', timeZone: 'UTC' });
export const monthName = (day: string) => MONTH.format(at(day));
export const fullDate = (day: string) => FULL.format(at(day));
/** 2026-12-27 → 27.12.2026 */
export const shortDate = (day: string) => day.split('-').reverse().join('.');
