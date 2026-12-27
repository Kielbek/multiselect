import { IncidentComponent } from './incident.component';
import { incidents, unknownAnswer } from './incidents';
describe('pamięć zdarzeń', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());
  it('zawiera cztery pytania i dopuszcza brak informacji', () => {
    for (const item of incidents) {
      expect(item.questions).toHaveLength(4);
      expect(item.questions.some((q) => q.correct === unknownAnswer)).toBe(true);
      for (const q of item.questions) {
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(unknownAnswer);
        expect(q.choices).toContain(q.correct);
      }
    }
  });
  it('po powrocie zachowuje zatwierdzone odpowiedzi i nie pokazuje opisu', () => {
    const first = new IncidentComponent();
    first.begin();
    first.picked.set(first.question().correct);
    first.submit();
    first.submit();
    const resumed = new IncidentComponent();
    resumed.begin();
    resumed.next();
    expect(resumed.state().answers).toHaveLength(1);
    for (let i = 1; i < 4; i++) {
      resumed.picked.set(resumed.question().correct);
      resumed.submit();
    }
    expect(resumed.score()).toBe(4);
    resumed.next();
    expect(resumed.state()).toEqual({ index: 1, answers: null });
  });
});
