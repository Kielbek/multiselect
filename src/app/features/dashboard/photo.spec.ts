import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PhotoComponent, photoDeck, photoRound } from './photo.component';
describe('rozpoznawanie fragmentów', () => {
  it('pokazuje każdą fotografię raz w serii i nie powtarza ostatniej na początku następnej', () => {
    const deck = photoDeck();
    expect(deck.length).toBe(10);
    expect(new Set(deck).size).toBe(deck.length);
    expect(photoDeck(deck[0]).pop()).not.toBe(deck[0]);
  });
  it('losuje zgodne i obce fragmenty wewnątrz sceny', () => {
    for (const same of [true, false]) {
      for (const i of photoDeck()) {
        const r = photoRound(i, same);
        expect(r.original).toBe(i);
        expect(r.source === r.original).toBe(same);
        expect(r.x >= 8 && r.x + 150 <= 758 && r.y >= 6 && r.y + 100 <= 506).toBe(true);
      }
    }
  });
  it('czeka na obraz, ukrywa go po 8 sekundach i zalicza jedną odpowiedź', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(PhotoComponent);
    try {
      const c = fixture.componentInstance;
      const results: boolean[] = [];
      c.answered.subscribe((ok) => results.push(ok));
      c.start();
      expect(c.phase()).toBe('ready');
      c.photos.forEach(() => c.onLoad());
      c.start();
      vi.advanceTimersByTime(7999);
      expect(c.phase()).toBe('show');
      vi.advanceTimersByTime(1);
      expect(c.phase()).toBe('ask');
      c.answer(c.task.original === c.task.source);
      c.answer(false);
      expect(results).toEqual([true]);
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });
});
