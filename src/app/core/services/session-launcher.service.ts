import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SessionConfig } from '../models/question.model';
import { HistoryService } from './history.service';
import { PaywallService } from './paywall.service';
import { FREE_PRESETS, TestEngineService } from './test-engine.service';

/** Jedno miejsce startu sesji: pyta o przerwanie trwającej, sprawdza bramkę i przechodzi do testu. */
@Injectable({ providedIn: 'root' })
export class SessionLauncherService {
  private readonly engine = inject(TestEngineService);
  private readonly history = inject(HistoryService);
  private readonly paywall = inject(PaywallService);
  private readonly router = inject(Router);
  readonly message = signal<string | null>(null);

  launch(config: SessionConfig): void {
    this.message.set(null);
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
    this.launch(FREE_PRESETS[preset]);
  }

  review(): void {
    const questionIds = this.history.reviewIds();
    this.launch({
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
    this.launch({
      preset: 'weak',
      title: 'Słabe obszary',
      mode: 'learn',
      count: 30,
      categories,
      timeFactor: null,
    });
  }
}
