import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { shuffle } from '../logic/sampling';
import { PSYCH_CATEGORIES, SessionConfig } from '../models/question.model';
import { AccountService } from './account.service';
import { HistoryService } from './history.service';
import { PaywallService } from './paywall.service';
import { QuestionBankService } from './question-bank.service';
import { StudyService } from './study.service';
import { FREE_PRESETS, TestEngineService } from './test-engine.service';

const TOPIC_SIZE = 15;

/** Jedno miejsce startu sesji: pyta o przerwanie trwającej, sprawdza bramkę i przechodzi do testu. */
@Injectable({ providedIn: 'root' })
export class SessionLauncherService {
  private readonly engine = inject(TestEngineService);
  private readonly history = inject(HistoryService);
  private readonly study = inject(StudyService);
  private readonly account = inject(AccountService);
  private readonly bank = inject(QuestionBankService);
  private readonly paywall = inject(PaywallService);
  private readonly router = inject(Router);
  readonly message = signal<string | null>(null);

  /** Bank wczytujemy dopiero tutaj, gdy sesja rusza ze strony z treścią. */
  async launch(config: SessionConfig | (() => SessionConfig)): Promise<void> {
    this.message.set(null);
    await this.account.ensure();
    await this.bank.ensure();
    if (this.bank.status() === 'error') {
      void this.router.navigate(['/pulpit']);
      return;
    }
    // Strony z treścią nie przechodzą przez bramkę banku, więc przerwaną sesję wczytujemy tutaj.
    this.engine.restore();
    this.start(typeof config === 'function' ? config() : config);
  }

  private start(config: SessionConfig): void {
    if (!this.paywall.require(this.engine.requiredFeature(config))) return;
    if (
      this.engine.active() &&
      !confirm('Masz niedokończoną sesję. Rozpocząć nową i porzucić tamtą?')
    )
      return;
    const result = this.engine.start(config);
    if (result.ok) void this.router.navigate(['/sesja']);
    else if (result.reason === 'locked') this.paywall.open(result.feature);
    else this.message.set('W bazie nie ma pytań pasujących do tych ustawień.');
  }

  free(preset: keyof typeof FREE_PRESETS): void {
    void this.launch(FREE_PRESETS[preset]);
  }

  /** Długość jak w prawdziwym badaniu: około 400 pytań (KWP w Poznaniu). */
  simulation(): void {
    void this.launch({
      preset: 'custom',
      title: 'Pełna symulacja MultiSelect',
      mode: 'exam',
      count: 400,
      categories: PSYCH_CATEGORIES,
      timeFactor: 1,
    });
  }

  /** Jeden temat testu wiedzy. Najpierw pytania, które idą najgorzej lub są nowe. */
  topic(name: string): void {
    void this.launch(() => {
      const { cards } = this.study.snapshot();
      const questionIds = shuffle(
        this.bank.accessible().filter((q) => q.type === 'knowledge' && q.traits[0] === name),
      )
        .sort((a, b) => (cards[a.id]?.level ?? 0) - (cards[b.id]?.level ?? 0))
        .slice(0, TOPIC_SIZE)
        .map((q) => q.id);
      return {
        preset: 'custom',
        title: `Test wiedzy: ${name}`,
        mode: 'learn',
        count: questionIds.length,
        categories: ['knowledge'],
        questionIds,
        timeFactor: null,
      };
    });
  }

  daily(): void {
    void this.launch(() => {
      const questionIds = this.study.plan().ids;
      return {
        preset: 'daily',
        title: 'Dzisiejsza nauka',
        mode: 'learn',
        count: questionIds.length,
        questionIds,
        timeFactor: null,
      };
    });
  }

  review(): void {
    const questionIds = this.history.reviewIds();
    void this.launch({
      preset: 'review',
      title: 'Powtórka błędów',
      mode: 'learn',
      count: 60,
      questionIds,
      timeFactor: null,
    });
  }

  weak(): void {
    const categories = this.history
      .weak()
      .slice(0, 3)
      .map((l) => l.category);
    void this.launch({
      preset: 'weak',
      title: 'Słabe obszary',
      mode: 'learn',
      count: 30,
      categories,
      timeFactor: null,
    });
  }
}
