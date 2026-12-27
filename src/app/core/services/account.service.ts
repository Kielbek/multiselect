import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PlanService } from './plan.service';

export interface OrderInfo {
  id: string;
  status: 'paid' | 'withdrawn' | 'refunded';
  amount: number;
  paidAt: number;
  /** Do kiedy można odstąpić od umowy; null, gdy już nie dotyczy. */
  withdrawUntil: number | null;
}
export interface Reminder {
  freq: 'daily' | 'workdays' | 'three';
  hour: number;
  exam: string | null;
}
interface Me {
  /** Czy właściciel włączył logowanie przez Google. */
  google?: boolean;
  price: { amount: number; open: boolean };
  user: {
    email: string;
    /** Konto z Google może nie mieć hasła. */
    password: boolean;
    active: boolean;
    orders: OrderInfo[];
    reminder: Reminder | null;
    sync: boolean;
  } | null;
}

export const zl = (grosze: number): string =>
  // Bez toLocaleString, bo pierwsze użycie ładuje dane językowe i na chwilę blokuje telefon.
  `${(grosze / 100).toFixed(grosze % 100 ? 2 : 0).replace('.', ',')}\u00a0zł`;

/** Konto, zakup i uprawnienia. O planie PRO decyduje wyłącznie serwer. */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly plan = inject(PlanService);
  private readonly me = signal<Me | null>(null);
  private loading: Promise<void> | undefined;

  readonly status = signal<'loading' | 'ready' | 'unavailable'>('loading');
  readonly user = computed(() => this.me()?.user ?? null);
  /** Napis na przycisku w nawigacji. Bez sieci nie wiemy, czy ktoś jest zalogowany. */
  readonly label = computed(() =>
    this.user() ? 'Moje konto' : this.status() === 'unavailable' ? 'Konto' : 'Zaloguj się',
  );
  readonly google = computed(() => this.me()?.google === true);
  readonly salesOpen = computed(() => this.me()?.price.open ?? false);
  readonly price = computed(() => (this.salesOpen() ? zl(this.me()!.price.amount) : null));

  ensure(): Promise<void> {
    return (this.loading ??= this.refresh());
  }

  async refresh(): Promise<void> {
    try {
      const me = await firstValueFrom(this.http.get<Me>('/api/me'));
      if (!me?.price) throw new Error('not an API');
      this.me.set(me);
      this.plan.applyEntitlement(me.user?.active === true);
      this.status.set('ready');
    } catch {
      // Brak sieci lub serwera: zostaje ostatni znany plan.
      this.status.set('unavailable');
    }
  }

  /** Link do ustawienia hasła: nowe konto, zapomniane hasło i zmiana hasła. */
  requestLink(email: string): Promise<string | null> {
    return this.post('/api/auth/request', { email });
  }
  setPassword(token: string, password: string): Promise<string | null> {
    return this.post('/api/auth/password', { token, password });
  }
  login(email: string, password: string): Promise<string | null> {
    return this.post('/api/auth/login', { email, password });
  }
  logout(): Promise<string | null> {
    return this.post('/api/auth/logout');
  }
  deleteAccount(): Promise<string | null> {
    return this.post('/api/account/delete');
  }
  withdraw(orderId: string): Promise<string | null> {
    return this.post('/api/withdraw', { orderId });
  }

  /** null wyłącza przypomnienia. */
  async saveReminder(reminder: Reminder | null): Promise<string | null> {
    const error = await this.post('/api/reminders', reminder ?? { freq: null });
    if (!error) await this.refresh();
    return error;
  }

  async stopSync(): Promise<string | null> {
    const error = await this.post('/api/progress/delete');
    if (!error) await this.refresh();
    return error;
  }

  /** Zwraca adres płatności albo komunikat błędu. */
  async checkout(): Promise<{ url: string } | { error: string }> {
    try {
      return await firstValueFrom(
        this.http.post<{ url: string }>('/api/checkout', { terms: true }),
      );
    } catch (e) {
      return { error: message(e) };
    }
  }

  /** null oznacza powodzenie, tekst to komunikat dla użytkownika. */
  private async post(url: string, body: object = {}): Promise<string | null> {
    try {
      await firstValueFrom(this.http.post(url, body));
      return null;
    } catch (e) {
      return message(e);
    }
  }
}

function message(e: unknown): string {
  const text = e instanceof HttpErrorResponse ? e.error?.error : null;
  return typeof text === 'string' ? text : 'Brak połączenia z serwerem. Spróbuj ponownie.';
}
