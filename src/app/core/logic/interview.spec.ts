import {
  CRITERIA,
  INTERVIEW_AREAS,
  INTERVIEW_MAX,
  areaPoints,
  drawInterview,
  interviewPoints,
  isResults,
  weakest,
} from './interview';

const all = (n: number) => Object.fromEntries(CRITERIA.map((c) => [c.id, n]));

describe('próbna rozmowa kwalifikacyjna', () => {
  it('ma te same obszary i punkty co arkusz z rozporządzenia', () => {
    expect(INTERVIEW_MAX).toBe(60);
    expect(
      INTERVIEW_AREAS.map((a) => [a.id, areaPoints(a, all(1)), areaPoints(a, all(4))]),
    ).toEqual([
      ['motivation', 5, 20],
      ['talk', 4, 16],
      ['people', 4, 16],
      ['self', 2, 8],
    ]);
    expect(interviewPoints(all(3))).toBe(45);
  });

  it('losuje pytania z każdego obszaru i nie powtarza poprzednich', () => {
    const first = drawInterview('full');
    expect(first).toHaveLength(12);
    expect(new Set(first.map((q) => q.text)).size).toBe(12);
    const used = first.map((q) => q.text);
    const second = drawInterview('full', used);
    expect(second.filter((q) => used.includes(q.text))).toEqual([]);
    expect(drawInterview('short').map((q) => q.area)).toEqual(INTERVIEW_AREAS.map((a) => a.name));
  });

  it('wskazuje najsłabsze kryteria, a przy samych czwórkach żadnego', () => {
    expect(weakest({ ...all(3), calm: 1, risks: 2 }, 2).map((c) => c.id)).toEqual([
      'calm',
      'risks',
    ]);
    expect(weakest(all(4))).toEqual([]);
  });

  it('odrzuca uszkodzoną historię', () => {
    expect(isResults([{ date: '2027-01-02', grades: all(2) }])).toBe(true);
    expect(isResults([{ date: '2027-01-02', grades: {} }])).toBe(false);
    expect(isResults([null])).toBe(false);
    expect(isResults('x')).toBe(false);
  });
});
