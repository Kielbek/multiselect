import { addDays, addMonths, monthWeeks, shortDate } from './month';

describe('kalendarz miesiąca', () => {
  it('zaczyna tydzień w poniedziałek i nie gubi dni', () => {
    const weeks = monthWeeks('2026-12-27'); // 1 grudnia 2026 to wtorek
    expect(weeks[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(monthWeeks('2027-02-10')).toHaveLength(4); // luty od poniedziałku do niedzieli
  });

  it('przechodzi przez koniec roku i zmianę czasu', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
  });

  it('skraca dzień, gdy miesiąc jest krótszy', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
  });

  it('zapisuje datę po polsku', () => {
    expect(shortDate('2027-01-05')).toBe('05.01.2027');
  });
});
