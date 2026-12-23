import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router } from '@angular/router';
import { Feature } from '../models/question.model';
import { PaywallService } from '../services/paywall.service';
import { PlanService } from '../services/plan.service';
import { TestEngineService } from '../services/test-engine.service';

/** Wpuszcza na trasę PRO albo wraca na pulpit i otwiera okno PRO. */
export const featureGuard =
  (feature: Feature): CanActivateFn =>
  () => {
    if (inject(PlanService).can(feature)) return true;
    inject(PaywallService).open(feature);
    return inject(Router).createUrlTree(['/']);
  };

export const activeSessionGuard: CanActivateFn = () =>
  inject(TestEngineService).active() || inject(Router).createUrlTree(['/']);

/** Egzaminu nie można cofnąć, a wyjście nie zatrzymuje zegara. */
export const leaveExamGuard: CanDeactivateFn<unknown> = () => {
  const engine = inject(TestEngineService);
  if (!engine.active() || !engine.isExam()) return true;
  return confirm(
    'Czas egzaminu będzie biegł dalej. Wrócisz do tego samego pytania z pulpitu. Opuścić test?',
  );
};
