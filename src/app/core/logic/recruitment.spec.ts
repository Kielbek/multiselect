import { describe, expect, it } from 'vitest';
import {
  Recruitment,
  STEPS,
  StepId,
  addMonths,
  isRecruitment,
  nextIntakes,
  retryDates,
  toCalendar,
  upcoming,
} from './recruitment';

const step = (id: StepId) => STEPS.find((s) => s.id === id)!;

describe('rekrutacja', () => {
  it('miesiące kończą się w ostatnim dniu, gdy brakuje daty', () => {
    expect(addMonths('2026-10-31', 4)).toBe('2027-02-28');
    expect(addMonths('2026-12-10', 12)).toBe('2027-12-10');
  });

  it('pokazuje tylko przyszłe terminy przyjęć', () => {
    expect(nextIntakes('2027-06-15')).toEqual(['2027-06-15', '2027-09-29', '2027-12-30']);
    expect(nextIntakes('2027-06-16')[0]).toBe('2027-09-29');
    expect(nextIntakes('2028-01-01')).toEqual([]);
  });

  it('podaje pierwszy dzień po upływie terminu', () => {
    const fail = { result: 'fail', letter: '2027-01-10', date: '2027-01-05' } as const;
    expect(retryDates(step('fitness'), fail)).toEqual({ apply: '2027-01-25', exam: null });
    expect(retryDates(step('psych'), fail)).toEqual({ apply: '2027-05-11', exam: '2027-07-06' });
    expect(retryDates(step('medical'), fail)?.apply).toBe('2027-05-11');
    expect(retryDates(step('knowledge'), fail)).toBeNull();
    expect(retryDates(step('fitness'), { ...fail, result: 'ok' })).toBeNull();
  });

  const r: Recruitment = {
    docs: [],
    steps: {
      psych: { date: '2027-02-10' },
      fitness: { date: '2027-01-12', time: '10:30' },
      knowledge: { date: '2027-01-12', time: '08:00' },
      documents: { date: '2026-12-01' },
      medical: { date: '2027-03-01', result: 'ok' },
    },
  };

  it('układa terminy po dacie i godzinie, bez minionych i zakończonych', () => {
    const list = upcoming(r, '2026-12-24');
    expect(list.map((e) => e.step.id)).toEqual(['knowledge', 'fitness', 'psych']);
    expect(list[0].days).toBe(19);
  });

  it('tworzy poprawny plik kalendarza', () => {
    const ics = toCalendar(upcoming(r, '2026-12-24'), new Date('2026-12-24T12:00:00Z'));
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain('DTSTART:20270112T080000\r\n');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270210\r\n');
    expect(ics).toContain('DTSTAMP:20261224T120000Z');
    const long = ics.split('\r\n').filter((l) => new TextEncoder().encode(l).length > 75);
    expect(long).toEqual([]);
    expect(ics.replaceAll('\r\n ', '')).toContain('strój i buty sportowe.');
  });

  it('odrzuca uszkodzony zapis', () => {
    expect(isRecruitment({ steps: {}, docs: [], command: 'opole' })).toBe(true);
    expect(isRecruitment({ steps: {}, docs: [], command: 5 })).toBe(false);
    expect(isRecruitment(r)).toBe(true);
    for (const bad of [null, {}, { docs: [], steps: { psych: { date: 'jutro' } } }])
      expect(isRecruitment(bad)).toBe(false);
  });
});
