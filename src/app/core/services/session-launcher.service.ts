import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SessionConfig } from '../models/question.model';
import { AccountService } from './account.service';
import { HistoryService } from './history.service';
import { PaywallService } from './paywall.service';
import { QuestionBankService } from './question-bank.service';
import { StudyService } from './study.service';
import { FREE_PRESETS, KNOWLEDGE_EXAM, TestEngineService } from './test-engine.service';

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

  knowledgeExam(): void {
    void this.launch(KNOWLEDGE_EXAM);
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
