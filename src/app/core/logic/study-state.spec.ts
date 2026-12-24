import { describe, expect, it } from 'vitest';
import { EMPTY_STUDY, StudyState, isStudy, mergeStudy } from './study-state';

const at = (day: string, h = 12) =>
  new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime();
const phone: StudyState = {
  cards: {
    a: { level: 3, due: '2027-01-20', t: at('2027-01-06') },
    b: { level: 1, due: '2027-01-05', t: at('2027-01-04') },
  },
  days: ['2027-01-04', '2027-01-06'],
  exam: '2027-02-01',
  setAt: at('2027-01-04'),
  started: { day: '2027-01-06', count: 4 },
};
const laptop: StudyState = {
  cards: {
    a: { level: 0, due: '2027-01-07', t: at('2027-01-07') },
    c: { level: 2, due: '2027-01-09' },
  },
  days: ['2027-01-05', '2027-01-06'],
  exam: '2027-03-01',
  focus: 'knowledge',
  setAt: at('2027-01-05'),
  started: { day: '2027-01-06', count: 9 },
};

describe('łączenie postępu', () => {
  it('bierze nowszą odpowiedź, wszystkie dni i ostatnio ustawioną datę testu', () => {
    const m = mergeStudy(phone, laptop);
    expect(m.cards['a'].level).toBe(0); // późniejszy błąd nie znika
    expect(Object.keys(m.cards)).toEqual(['a', 'b', 'c']);
    expect(m.days).toEqual(['2027-01-04', '2027-01-05', '2027-01-06']);
    expect(m.exam).toBe('2027-03-01');
    expect(m.focus).toBe('knowledge');
    expect(m.started.count).toBe(9);
  });

  it('nie zależy od kolejności ani powtórzeń', () => {
    const m = JSON.stringify(mergeStudy(phone, laptop));
    expect(JSON.stringify(mergeStudy(laptop, phone))).toBe(m);
    expect(JSON.stringify(mergeStudy(JSON.parse(m), phone))).toBe(m);
    expect(JSON.stringify(mergeStudy(JSON.parse(m), EMPTY_STUDY))).toBe(m);
  });

  it('wyczyszczony postęp nie wraca z drugiego urządzenia', () => {
    const cleared: StudyState = { ...EMPTY_STUDY, clearedAt: at('2027-01-06', 20) };
    const m = mergeStudy(phone, cleared);
    expect(m.cards).toEqual({});
    expect(m.days).toEqual([]);
    expect(m.exam).toBe('2027-02-01');
    // To, czego nauczono się po wyczyszczeniu, zostaje.
    expect(Object.keys(mergeStudy(laptop, cleared).cards)).toEqual(['a']);
  });

  it('odrzuca uszkodzone dane', () => {
    expect(isStudy(phone)).toBe(true);
    for (const bad of [
      null,
      [],
      { ...phone, days: ['x'] },
      { ...phone, cards: { a: { level: 1.5, due: '2027-01-01' } } },
      { ...phone, setAt: 'wczoraj' },
    ])
      expect(isStudy(bad)).toBe(false);
  });
});
