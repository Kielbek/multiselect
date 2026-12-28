import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router } from '@angular/router';
import { Feature } from '../models/question.model';
import { AccountService } from '../services/account.service';
import { PaywallService } from '../services/paywall.service';
import { PlanService } from '../services/plan.service';
import { QuestionBankService } from '../services/question-bank.service';
import { SyncService } from '../services/sync.service';
import { TestEngineService } from '../services/test-engine.service';

/** Bank i przerwana sesja muszą być gotowe, zanim ruszą pozostałe bramki. */
export const bankGuard: CanActivateFn = async () => {
  const account = inject(AccountService);
  const bank = inject(QuestionBankService);
  const engine = inject(TestEngineService);
  const sync = inject(SyncService);
  // Najpierw uprawnienie, bo od niego zależy, które pytania wczytać.
  await account.ensure();
  sync.start();
  await bank.ensure();
  if (bank.status() === 'ready') engine.restore();
  return true;
};

/** Wpuszcza na trasę PRO albo wraca do listy testów i otwiera okno PRO. */
export const featureGuard =
  (feature: Feature): CanActivateFn =>
  () => {
    if (inject(PlanService).can(feature)) return true;
    inject(PaywallService).open(feature);
    return inject(Router).createUrlTree(['/testy']);
  };

export const activeSessionGuard: CanActivateFn = () =>
  inject(TestEngineService).active() || inject(Router).createUrlTree(['/pulpit']);

/** Egzaminu nie można cofnąć, a wyjście nie zatrzymuje zegara. */
export const leaveExamGuard: CanDeactivateFn<unknown> = () => {
  const engine = inject(TestEngineService);
  if (!engine.active() || !engine.isExam()) return true;
  return confirm(
    'Czas egzaminu będzie biegł dalej. Wrócisz do tego samego pytania z pulpitu. Opuścić test?',
  );
};
