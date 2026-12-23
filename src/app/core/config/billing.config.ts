import { InjectionToken } from '@angular/core';

export interface BillingConfig {
  /** POST, zwraca { url } sesji Stripe Checkout. null = płatności wyłączone. */
  checkoutUrl: string | null;
  /** GET, zwraca { active, expiresAt } na podstawie danych zapisanych przez webhook. */
  entitlementUrl: string | null;
  /** Np. "49 zł / 3 miesiące". */
  priceLabel: string | null;
  /** Podgląd PRO dla testerów. Wyłącz przed uruchomieniem sprzedaży. */
  demoEnabled: boolean;
  demoMinutes: number;
}

export const BILLING_CONFIG = new InjectionToken<BillingConfig>('BILLING_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    checkoutUrl: null,
    entitlementUrl: null,
    priceLabel: null,
    demoEnabled: true,
    demoMinutes: 60,
  }),
});
