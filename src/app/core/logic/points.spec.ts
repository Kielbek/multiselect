import { FITNESS_PASS, TRIALS, nextNorm, normRows, trialPoints } from './points';

const [ball, situps, turns, poles] = TRIALS;

describe('punkty za sprawność', () => {
  it('liczy granice norm tak jak tabela w rozporządzeniu', () => {
    expect([10.5, 10, 9.5, 9, 5, 4.5, 4].map((v) => trialPoints(ball, v))).toEqual([
      15, 14, 13, 13, 9, 8, 0,
    ]);
    expect([29, 28, 27, 16, 14, 13].map((v) => trialPoints(situps, v))).toEqual([
      15, 14, 14, 8, 8, 0,
    ]);
    expect([25, 25.1, 26, 31.1, 33, 33.1].map((v) => trialPoints(turns, v))).toEqual([
      15, 14, 14, 8, 8, 0,
    ]);
    expect([27, 26, 21, 20, 19, 18].map((v) => trialPoints(poles, v))).toEqual([
      15, 14, 9, 8, 8, 0,
    ]);
  });

  it('minimum w każdej próbie daje dokładnie próg zaliczenia', () => {
    const sum = TRIALS.reduce((s, t) => s + trialPoints(t, t.norms.at(-1)![0]), 0);
    expect(sum).toBe(FITNESS_PASS);
  });

  it('podpowiada następny próg', () => {
    expect(nextNorm(situps, 24)).toEqual({ limit: 25, points: 13 });
    expect(nextNorm(turns, 27.4)).toEqual({ limit: 27, points: 13 });
    expect(nextNorm(turns, 40)).toEqual({ limit: 33, points: 8 });
    expect(nextNorm(poles, 30)).toBeNull();
  });

  it('opisuje zakresy', () => {
    expect(normRows(situps).map((r) => r.range)).toEqual([
      '29 i więcej',
      '27–28',
      '25–26',
      '23–24',
      '21–22',
      '19–20',
      '17–18',
      '14–16',
      '13 i mniej',
    ]);
    expect(
      normRows(turns)
        .map((r) => r.range)
        .slice(-3),
    ).toEqual(['30,1–31', '31,1–33', '33,1 i więcej']);
    expect(normRows(poles).at(-2)).toEqual({ range: '19–20', points: 8 });
    expect(normRows(ball).at(-1)!.range).toBe('4 i mniej');
  });
});
