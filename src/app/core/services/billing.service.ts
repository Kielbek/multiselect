import { HttpClient } from '@angular/common/http';
import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BILLING_CONFIG } from '../config/billing.config';
import { PlanService } from './plan.service';

interface Entitlement {
  active: boolean;
  expiresAt: number | null;
}

/**
 * Miejsce na Stripe. Przeglądarka tylko przekierowuje do Checkout i pyta serwer o uprawnienie.
 * O zakupie decyduje webhook po stronie serwera, nigdy sam powrót z płatności.
 */
@Injectable({ providedIn: 'root' })
export class BillingService {
  private readonly http = inject(HttpClient);
  private readonly plan = inject(PlanService);
  private readonly config = inject(BILLING_CONFIG);
  private readonly document = inject(DOCUMENT);

  readonly configured = this.config.checkoutUrl !== null && this.config.entitlementUrl !== null;
  readonly priceLabel = this.config.priceLabel;
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  async startCheckout(): Promise<void> {
    if (!this.configured || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const { url } = await firstValueFrom(
        this.http.post<{ url: string }>(this.config.checkoutUrl!, {}),
      );
      this.document.location.assign(url);
    } catch {
      this.error.set('Nie udało się otworzyć płatności. Sprawdź połączenie i spróbuj ponownie.');
    } finally {
      this.busy.set(false);
    }
  }

  /** Wywoływane przy starcie aplikacji, także po powrocie z płatności. */
  async refreshEntitlement(): Promise<void> {
    if (!this.config.entitlementUrl) return;
    try {
      const e = await firstValueFrom(this.http.get<Entitlement>(this.config.entitlementUrl));
      this.plan.applyEntitlement(e.active === true, e.expiresAt ?? null);
    } catch {
      /* Brak sieci: zostaje ostatni znany plan wraz z terminem ważności. */
    }
  }
}
