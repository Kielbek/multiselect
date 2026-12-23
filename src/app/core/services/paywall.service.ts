import { Injectable, inject, signal } from '@angular/core';
import { Feature } from '../models/question.model';
import { PlanService } from './plan.service';

/** Otwiera okno PRO i pilnuje, by zablokowana akcja się nie wykonała. */
@Injectable({ providedIn: 'root' })
export class PaywallService {
  private readonly plan = inject(PlanService);
  readonly feature = signal<Feature | null>(null);

  open(feature: Feature): void {
    this.feature.set(feature);
  }

  close(): void {
    this.feature.set(null);
  }

  /** true, gdy plan pozwala na funkcję; w przeciwnym razie pokazuje okno PRO. */
  require(feature: Feature): boolean {
    if (this.plan.can(feature)) return true;
    this.open(feature);
    return false;
  }
}
