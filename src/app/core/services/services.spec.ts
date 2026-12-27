import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { vi } from 'vitest';
import proJson from '../../../../server/questions-pro.json';
import freeJson from '../../../../public/assets/questions.json';
import { featureGuard } from '../guards/plan.guard';
import { SessionConfig } from '../models/question.model';
import { HistoryService } from './history.service';
import { PaywallService } from './paywall.service';
import { PlanService } from './plan.service';
import { QuestionBankService } from './question-bank.service';
import { FREE_PRESETS, KNOWLEDGE_EXAM, TestEngineService } from './test-engine.service';

/** Obie części naraz, żeby silnik i bramki sprawdzić na pełnej bazie. */
const baseJson = { ...freeJson, questions: [...freeJson.questions, ...proJson.questions] };

const EXAM: SessionConfig = {
  preset: 'custom',
  title: 'S',
  mode: 'exam',
  count: 100,
  timeFactor: 1,
};

async function setup() {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  const bank = TestBed.inject(QuestionBankService);
  const loading = bank.load();
  TestBed.inject(HttpTestingController).expectOne('assets/questions.json').flush(baseJson);
  await loading;
  return {
    bank,
    plan: TestBed.inject(PlanService),
    engine: TestBed.inject(TestEngineService),
    history: TestBed.inject(HistoryService),
  };
}

describe('plan, bank i silnik', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: new Date('2026-01-10T10:00:00Z') });
  });
  afterEach(() => {
    TestBed.inject(TestEngineService).abandon();
    vi.useRealTimers();
  });

  it('FREE widzi tylko pytania free i nie uruchomi symulacji', async () => {
    const { bank, engine } = await setup();
    expect(bank.accessible().every((q) => q.tier === 'free')).toBe(true);
    expect(engine.start(EXAM)).toEqual({ ok: false, reason: 'locked', feature: 'examSimulation' });
    expect(engine.active()).toBe(false);
  });

  it('nie pozwala powiększyć darmowego szablonu', async () => {
    const { engine } = await setup();
    engine.start({ ...EXAM, preset: 'diagnostic', count: 500 });
    expect(engine.total()).toBe(24);
  });

  it('demo odblokowuje PRO i samo wygasa, także po odświeżeniu', async () => {
    const { plan, bank, engine } = await setup();
    plan.startDemo();
    expect(bank.accessible()).toHaveLength(baseJson.questions.length);
    expect(engine.start(EXAM)).toEqual({ ok: true });
    expect(engine.total()).toBe(100);
    engine.abandon();
    expect((await setup()).plan.isPro()).toBe(true);
    await vi.advanceTimersByTimeAsync(61 * 60_000);
    expect(TestBed.inject(PlanService).isPro()).toBe(false);
    expect((await setup()).plan.isPro()).toBe(false);
  });

  it('strażnik trasy cofa na pulpit i otwiera okno PRO', async () => {
    const { plan } = await setup();
    const run = () =>
      TestBed.runInInjectionContext(() =>
        featureGuard('interviewPrep')({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      );
    expect(run()).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(PaywallService).feature()).toBe('interviewPrep');
    plan.startDemo();
    expect(run()).toBe(true);
  });

  it('egzamin: bez cofania, bez zmiany po zatwierdzeniu i bez pustego „Dalej”', async () => {
    const { engine } = await setup();
    engine.start(FREE_PRESETS.diagnostic);
    engine.next();
    expect(engine.index()).toBe(0);
    engine.select(1);
    engine.select(0);
    expect(engine.selected()).toBe(0);
    engine.next();
    expect(engine.index()).toBe(1);
    expect(engine.previous()).toBe(false);
    expect(engine.index()).toBe(1);
  });

  it('próbny test wiedzy za darmo: 40 pytań, 40 minut, powrót i zmiana odpowiedzi', async () => {
    const { engine, plan, history } = await setup();
    expect(engine.start(KNOWLEDGE_EXAM).ok).toBe(true);
    expect(engine.total()).toBe(40);
    expect(engine.secondsLeft()).toBe(40 * 60);
    expect(engine.current()?.type).toBe('knowledge');

    const right = engine.current()!.correctIndex!;
    engine.select((right + 1) % 4);
    engine.next();
    engine.next(); // pominięte
    expect(engine.previous()).toBe(true);
    engine.goTo(0);
    expect(engine.selected()).toBe((right + 1) % 4);
    expect(engine.answer()).toBeNull(); // nie zdradza klucza przed końcem
    engine.select(right);
    engine.goTo(5);
    engine.select((engine.current()!.correctIndex! + 1) % 4);
    const done = engine.finish()!;
    // Pominięte liczą się do wyniku, ale do powtórek trafia tylko błąd.
    expect([done.correct, done.gradable]).toEqual([1, 40]);
    expect(history.mistakes()).toHaveLength(1);
  });

  it('sesja z jednego tematu bierze tylko wskazane pytania i wymaga PRO', async () => {
    const { engine, plan, bank } = await setup();
    const ids = bank
      .accessible()
      .filter((q) => q.traits[0] === 'Etyka zawodowa')
      .map((q) => q.id);
    expect(ids.length).toBeGreaterThan(0);
    const config: SessionConfig = {
      preset: 'custom',
      title: 'Temat',
      mode: 'learn',
      count: ids.length,
      categories: ['knowledge'],
      questionIds: ids,
      timeFactor: null,
    };
    expect(engine.start(config)).toMatchObject({ reason: 'locked' });
    plan.startDemo();
    expect(engine.start(config).ok).toBe(true);
    expect(engine.total()).toBe(ids.length);
    expect(engine.current()?.traits[0]).toBe('Etyka zawodowa');
  });

  it('test diagnostyczny nie miesza się z testem wiedzy', async () => {
    const { engine, bank } = await setup();
    engine.start(FREE_PRESETS.diagnostic);
    const ids = (engine as unknown as { state: () => { questionIds: string[] } }).state()
      .questionIds;
    expect(ids).toHaveLength(24);
    expect(ids.some((id) => bank.get(id)!.type === 'knowledge')).toBe(false);
  });

  it('nauka: odpowiedź zatwierdza się od razu, a cofanie działa', async () => {
    const { engine } = await setup();
    engine.start(FREE_PRESETS['mini-verbal']);
    engine.select(1);
    engine.select(2);
    expect(engine.answer()?.value).toBe(1);
    engine.next();
    expect(engine.previous()).toBe(true);
    expect(engine.answer()?.value).toBe(1);
    expect(engine.secondsLeft()).toBeNull();
  });

  it('ignoruje nieprawidłowe indeksy pytań podczas egzaminu', async () => {
    const { engine } = await setup();
    engine.start(KNOWLEDGE_EXAM);
    engine.goTo(3);
    for (const index of [-1, 1.5, NaN, engine.total()]) {
      engine.goTo(index);
      expect(engine.index()).toBe(3);
    }
  });

  it('odrzuca spóźnioną zmianę odpowiedzi przed kolejnym tyknięciem zegara', async () => {
    const { engine } = await setup();
    engine.start(KNOWLEDGE_EXAM);
    engine.select(1);
    vi.setSystemTime(Date.now() + engine.secondsLeft()! * 1000);
    engine.select(2);
    expect(engine.finished()?.answers[0].value).toBe(1);
    expect(engine.active()).toBe(false);
  });

  it('po limicie pytania kliknięcie nie zaznacza odpowiedzi w następnym', async () => {
    const { engine, plan } = await setup();
    plan.startDemo();
    engine.start({ ...EXAM, categories: ['verbal'] });
    vi.setSystemTime(Date.now() + engine.current()!.timeLimitSec! * 1000);
    engine.select(1);
    expect(engine.index()).toBe(1);
    expect(engine.selected()).toBeNull();
    expect(engine.finish()?.timedOut).toBe(1);
  });

  it('od razu kończy przywrócony egzamin po terminie', async () => {
    const { engine } = await setup();
    engine.start(KNOWLEDGE_EXAM);
    engine.select(1);
    vi.setSystemTime(Date.now() + engine.secondsLeft()! * 1000);
    const { engine: again } = await setup();
    again.restore();
    expect(again.active()).toBe(false);
    expect(again.finished()?.answers[0].value).toBe(1);
    engine.abandon();
  });

  it('po czasie kończy egzamin i zapisuje raport', async () => {
    const { engine, history } = await setup();
    engine.start(FREE_PRESETS.diagnostic);
    engine.select(1);
    engine.next();
    await vi.advanceTimersByTimeAsync(engine.secondsLeft()! * 1000 + 500);
    expect(engine.active()).toBe(false);
    expect(engine.finished()?.id).toBe(history.attempts()[0].id);
  });

  it('po limicie zadania przechodzi dalej i liczy brak odpowiedzi', async () => {
    const { engine, plan } = await setup();
    plan.startDemo();
    engine.start({ ...EXAM, categories: ['verbal'] });
    const limit = engine.current()!.timeLimitSec! * 1000;
    await vi.advanceTimersByTimeAsync(limit - 1000);
    expect(engine.index()).toBe(0);
    await vi.advanceTimersByTimeAsync(1500);
    expect(engine.index()).toBe(1);
    expect(engine.finish()).toMatchObject({ gradable: 1, correct: 0, timedOut: 1 });
  });

  it('przywraca sesję po odświeżeniu, a zegar biegnie dalej', async () => {
    const { engine } = await setup();
    engine.start(FREE_PRESETS.diagnostic);
    engine.select(1);
    engine.next();
    const left = engine.secondsLeft()!;
    const { engine: again } = await setup();
    vi.setSystemTime(Date.now() + 5000);
    again.restore();
    expect(again.index()).toBe(1);
    expect(again.secondsLeft()).toBe(left - 5);
    engine.abandon();
  });

  it('sprzeczne pary trafiają do powtórek i znikają po spójnej odpowiedzi', async () => {
    const { engine, history, bank } = await setup();
    const play = (consistent: boolean) => {
      engine.start(FREE_PRESETS['pair-preview']);
      while (engine.active()) {
        const q = engine.current()!;
        const high = q.type === 'likert' ? 5 : 1;
        const low = q.type === 'likert' ? 1 : 0;
        const second = q.id.endsWith('b');
        const same = bank.get(q.id)!.consistencyRule === 'same';
        engine.select(second && same !== consistent ? low : high);
        engine.next();
      }
    };
    play(false);
    expect(history.attempts()[0].report.contradictions).toBe(5);
    expect(history.mistakes()).toHaveLength(10);
    for (let i = 0; i < 40 && history.mistakes().length; i++) play(true);
    expect(history.mistakes()).toEqual([]);
    expect(history.attempts().length).toBeLessThanOrEqual(20);
  });

  it('import zapisuje paczkę i przywraca ją po odświeżeniu', async () => {
    const { bank } = await setup();
    const pack = {
      name: 'Moja',
      questions: [{ ...baseJson.questions[50], id: 'moje-1', text: 'Zupełnie nowe zdanie.' }],
    };
    expect(bank.importPack(JSON.stringify(pack), 'a.json').added).toBe(1);
    expect(bank.importPack(JSON.stringify(pack), 'a.json').added).toBe(0);
    expect(bank.importPack('nie json', 'b.json').errors).toHaveLength(1);
    const { bank: again } = await setup();
    expect(again.all()).toHaveLength(baseJson.questions.length + 1);
    again.removePack(again.packs()[0].id);
    expect(again.all()).toHaveLength(baseJson.questions.length);
  });

  it('uszkodzone dane w localStorage nie psują startu', async () => {
    for (const k of ['plan', 'session', 'history', 'flagged', 'packs'])
      localStorage.setItem(`mst.${k}`, '{"zle":[');
    const { engine, plan, history } = await setup();
    engine.restore();
    expect([engine.active(), plan.isPro(), history.attempts().length]).toEqual([false, false, 0]);
  });
});
