import { vi } from 'vitest';
import { cubeRound, VisualComponent } from './visual.component';

describe('trening wzrokowy', () => {
  it('tylko jedna odpowiedź zachowuje kolejność ścian', () => {
    for (let i = 0; i < 50; i++) {
      const { model, options, answer } = cubeRound();
      const [a, b, c] = model;
      expect(new Set(options.map((o) => o.join())).size).toBe(4);
      expect(
        options.filter((o) => [[b, c, a].join(), [c, a, b].join()].includes(o.join())),
      ).toEqual([answer]);
    }
  });
  it('ukrywa wzór po pięciu sekundach i zalicza go tylko raz', () => {
    vi.useFakeTimers();
    try {
      const v = new VisualComponent();
      v.start();
      vi.advanceTimersByTime(4999);
      expect(v.phase()).toBe('show');
      vi.advanceTimersByTime(1);
      expect(v.phase()).toBe('recall');
      expect(v.pattern.every((i) => !v.mark(i))).toBe(true);
      v.pattern.forEach((i) => v.toggle(i));
      v.check();
      v.check();
      expect(v.score()).toBe(1);
      expect(v.attempts()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
