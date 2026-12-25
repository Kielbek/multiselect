import free from '../../../../public/assets/questions.json';
import pro from '../../../../server/questions-pro.json';
import { Question } from '../models/question.model';
import { Cards, addDays, dailyPlan, newQuota, review, streak } from './study';

const pool = [...free.questions, ...pro.questions] as unknown as Question[];
const T = '2026-03-27';

describe('nauka w odstępach', () => {
  it('wydłuża odstęp po poprawnych odpowiedziach i cofa po błędzie', () => {
    let card = review(undefined, true, T, null);
    expect(card).toEqual({ level: 1, due: '2026-03-28' });
    card = review(card, true, card.due, null);
    expect(card).toEqual({ level: 2, due: '2026-03-31' }); // zmiana czasu nie przesuwa dnia
    expect(review(card, true, '2026-03-29', null)).toBe(card);
    expect(review(card, false, '2026-03-29', null)).toEqual({ level: 0, due: '2026-03-29' });
  });

  it('nie planuje powtórki po teście', () => {
    const card = { level: 4, due: T };
    expect(review(card, true, T, '2026-04-05').due).toBe('2026-04-04');
    expect(review(card, true, T, addDays(T, 1)).due).toBe(addDays(T, 1));
  });

  it('rozkłada nowe zadania do dnia testu', () => {
    expect(newQuota(460, T, null)).toBe(10);
    expect(newQuota(160, T, addDays(T, 13))).toBe(16);
    expect(newQuota(460, T, addDays(T, 2))).toBe(0);
  });

  it('układa dzień: najpierw zaległe, potem nowe z każdej kategorii, bez pytań o cechy', () => {
    const task = pool.find((q) => q.category === 'logic')!;
    const cards: Cards = { [task.id]: { level: 1, due: addDays(T, -2) } };
    const plan = dailyPlan(pool, cards, T, null);
    expect(plan.ids[0]).toBe(task.id);
    expect(plan.fresh).toHaveLength(10);
    const cats = new Set(plan.fresh.map((id) => pool.find((q) => q.id === id)!.category));
    expect([...cats].sort()).toEqual(['figural', 'knowledge', 'logic', 'verbal']);
    expect(dailyPlan(pool, cards, T, null, 10).fresh).toHaveLength(0);
  });

  it('przy dużych zaległościach liczy tylko powtórki z dzisiejszej sesji', () => {
    const cards: Cards = Object.fromEntries(
      pool.map((q) => [q.id, { level: 1, due: addDays(T, -1) }]),
    );
    const plan = dailyPlan(pool, cards, T, null);
    expect(plan.ids).toHaveLength(30);
    expect(plan.due).toHaveLength(30);
  });

  it('liczy serię dni', () => {
    expect(streak([addDays(T, -2), addDays(T, -1)], T)).toBe(2);
    expect(streak([addDays(T, -2)], T)).toBe(0);
  });
});
