import { DatePipe } from '@angular/common';
import { Component, DOCUMENT, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService, OrderInfo, zl } from '../../core/services/account.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { SyncComponent } from './sync.component';
import { RemindersComponent } from './reminders.component';
import { PRO_BENEFITS } from '../../shared/ui/format';

@Component({
  selector: 'app-account',
  imports: [DatePipe, RouterLink, EmptyStateComponent, RemindersComponent, SyncComponent],
  template: `
    <div class="page max-w-3xl space-y-5">
      <h1 class="text-2xl">Konto</h1>

      @if (error(); as text) {
        <p role="alert" class="bg-bad-soft text-bad rounded-md p-4">{{ text }}</p>
      }

      @if (token()) {
        <section class="panel">
          <h2 class="text-lg">Dokończ logowanie</h2>
          <button
            type="button"
            class="btn btn-primary mt-4 px-6"
            [disabled]="busy()"
            (click)="verify()"
          >
            Zaloguj mnie
          </button>
        </section>
      } @else if (account.status() === 'loading') {
        <div class="skeleton panel" role="status">
          <span class="sr-only">Sprawdzam konto…</span>
          <div class="sk h-6 w-56"></div>
          <div class="sk mt-4 h-4 w-72 max-w-full"></div>
          <div class="sk mt-6 h-11"></div>
        </div>
      } @else if (account.status() === 'unavailable') {
        <app-empty art="plug">
          <p>Konta są chwilowo niedostępne. Darmowy trening działa bez nich.</p>
          <div class="mt-4 flex flex-wrap gap-3">
            <button type="button" class="btn" (click)="account.refresh()">Spróbuj ponownie</button>
            <a routerLink="/pulpit" class="btn btn-primary">Otwórz trening</a>
          </div>
        </app-empty>
      } @else if (!account.user()) {
        <section class="panel" aria-labelledby="login">
          @if (sentTo(); as email) {
            <app-empty art="mail">
              <h2 id="login" class="text-lg">Sprawdź pocztę</h2>
              <p class="mt-2" role="status">
                Link do logowania poszedł na <strong class="break-all">{{ email }}</strong>. Działa
                15 minut. Jeśli go nie widać, zajrzyj do spamu.
              </p>
              <button type="button" class="btn mt-4" (click)="sentTo.set(null)">Zmień adres</button>
            </app-empty>
          } @else {
            <h2 id="login" class="text-lg">Zaloguj się lub załóż konto</h2>
            <p class="text-muted mt-2">
              Wyślemy link, bez hasła. Konto jest potrzebne do planu PRO, przypomnień i nauki na
              kilku urządzeniach.
            </p>
            <form
              class="mt-4 flex flex-wrap items-end gap-3"
              (submit)="request($event, email.value)"
            >
              <label class="block min-w-60 flex-1">
                <span class="text-sm">Adres e-mail</span>
                <input
                  #email
                  type="email"
                  name="email"
                  autocomplete="email"
                  required
                  class="field mt-1 text-base"
                />
              </label>
              <button type="submit" class="btn btn-primary px-6" [disabled]="busy()">
                {{ busy() ? 'Wysyłam…' : 'Wyślij link' }}
              </button>
            </form>
            <p class="text-muted mt-3 text-sm">
              Jak używamy adresu:
              <a routerLink="/prywatnosc" class="text-accent underline">Prywatność</a>.
            </p>
          }
          <details class="border-line mt-5 border-t pt-1">
            <summary class="text-accent min-h-11 cursor-pointer py-3 text-sm">
              Wklej link z maila
            </summary>
            <p class="text-muted text-sm">
              Gdy link otwiera się w Safari zamiast w aplikacji z ekranu telefonu.
            </p>
            <form class="mt-3 flex flex-wrap items-end gap-3" (submit)="paste($event, link.value)">
              <label class="block min-w-60 flex-1">
                <span class="text-sm">Link do logowania</span>
                <input
                  #link
                  type="text"
                  name="link"
                  autocomplete="off"
                  required
                  class="field mt-1 text-base"
                />
              </label>
              <button type="submit" class="btn" [disabled]="busy()">Zaloguj</button>
            </form>
          </details>
        </section>
      } @else {
        @if (account.user(); as user) {
          @if (platnosc() === 'ok' && !user.active) {
            <p role="status" class="bg-accent-soft rounded-md p-4">
              @if (waiting()) {
                Czekamy na potwierdzenie płatności. Zwykle trwa to kilka sekund.
              } @else {
                Bank jeszcze nie potwierdził płatności. Dostęp włączy się sam, a potwierdzenie
                przyjdzie mailem.
              }
            </p>
          }
          <section class="panel" aria-labelledby="plan">
            <h2 id="plan" class="text-lg">
              {{ user.active ? 'Plan PRO jest aktywny' : 'Masz plan darmowy' }}
            </h2>
            <p class="text-muted mt-1 break-all">{{ user.email }}</p>
            @if (user.active) {
              <p class="mt-2">Dostęp nie ma limitu czasu.</p>
              <a routerLink="/pulpit" class="btn btn-primary mt-4">Otwórz trening</a>
            }
          </section>

          @if (!user.active) {
            <section class="panel" aria-labelledby="buy">
              <h2 id="buy" class="text-lg">Kup PRO</h2>
              @if (account.price(); as price) {
                <p class="mt-2 text-2xl font-semibold">{{ price }}</p>
                <p class="text-muted mt-1">Płacisz raz i masz dostęp bez limitu czasu.</p>
                <ul class="mt-4 list-disc space-y-1 pl-5">
                  @for (b of benefits; track b) {
                    <li>{{ b }}</li>
                  }
                </ul>
                <label class="mt-5 flex gap-3">
                  <input
                    type="checkbox"
                    class="accent-accent mt-1 size-4 shrink-0"
                    [checked]="terms()"
                    (change)="terms.set(!terms())"
                  />
                  <span
                    >Akceptuję
                    <a routerLink="/regulamin" target="_blank" class="text-accent underline"
                      >regulamin</a
                    >
                    i chcę dostać dostęp od razu, przed upływem 14 dni na odstąpienie od
                    umowy.</span
                  >
                </label>
                <button
                  type="button"
                  class="btn btn-primary mt-4 px-6 text-base"
                  [disabled]="busy()"
                  (click)="buy()"
                >
                  {{ busy() ? 'Otwieram płatność…' : 'Zamawiam z obowiązkiem zapłaty' }}
                </button>
              } @else {
                <p class="text-muted mt-2">Sprzedaż PRO jeszcze nie ruszyła.</p>
              }
            </section>
          }

          <app-sync />
          <app-reminders />

          @if (user.orders.length) {
            <section class="panel" aria-labelledby="orders">
              <h2 id="orders" class="text-lg">Zakupy</h2>
              <ul class="divide-line divide-y">
                @for (o of user.orders; track o.id) {
                  <li class="py-4">
                    <p>
                      Plan PRO, {{ zl(o.amount) }},
                      {{ o.paidAt | date: 'dd.MM.yyyy' }}
                    </p>
                    @if (o.status !== 'paid') {
                      <p class="text-muted text-sm">
                        {{
                          o.status === 'refunded'
                            ? 'Pieniądze zwrócone.'
                            : 'Odstąpiono od umowy, zwrot w toku.'
                        }}
                      </p>
                    } @else if (canWithdraw(o)) {
                      @if (confirming() === o.id) {
                        <div class="bg-sunken mt-3 rounded-md p-4">
                          <p>
                            Dostęp PRO z tego zakupu skończy się od razu, a my zwrócimy
                            {{ zl(o.amount) }}. Potwierdzenie wyślemy na {{ user.email }}.
                          </p>
                          <div class="mt-3 flex flex-wrap gap-3">
                            <button
                              type="button"
                              class="btn btn-primary"
                              [disabled]="busy()"
                              (click)="withdraw(o)"
                            >
                              Potwierdź odstąpienie od umowy
                            </button>
                            <button type="button" class="btn" (click)="confirming.set(null)">
                              Zostaję przy PRO
                            </button>
                          </div>
                        </div>
                      } @else {
                        <button
                          type="button"
                          class="text-accent min-h-11 text-sm underline"
                          (click)="confirming.set(o.id)"
                        >
                          Odstąp od umowy tutaj
                        </button>
                        <span class="text-muted text-sm">
                          do {{ o.withdrawUntil | date: 'dd.MM.yyyy' }}</span
                        >
                      }
                    }
                  </li>
                }
              </ul>
            </section>
          }

          <section class="panel flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" class="btn" [disabled]="busy()" (click)="logout()">
              Wyloguj
            </button>
            <button
              type="button"
              class="text-bad min-h-11 text-sm underline"
              [disabled]="busy()"
              (click)="remove()"
            >
              Usuń konto
            </button>
          </section>
        }
      }
    </div>
  `,
})
export class AccountComponent implements OnInit {
  /** Z adresu po powrocie z płatności. */
  readonly platnosc = input<string>();
  protected readonly account = inject(AccountService);
  private readonly document = inject(DOCUMENT);

  protected readonly zl = zl;
  protected readonly benefits = PRO_BENEFITS;
  protected readonly token = signal<string | null>(null);
  protected readonly sentTo = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly waiting = signal(false);
  protected readonly terms = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly confirming = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const { location, defaultView } = this.document;
    const token = new URLSearchParams(location.hash.slice(1)).get('token');
    if (token) {
      this.token.set(token);
      // Jednorazowy link nie powinien zostać w historii przeglądarki.
      defaultView?.history.replaceState(defaultView.history.state, '', location.pathname);
    }
    await this.account.refresh();
    if (this.platnosc() === 'ok') await this.waitForPayment();
  }

  protected canWithdraw(o: OrderInfo): boolean {
    return (o.withdrawUntil ?? 0) > Date.now();
  }

  protected request(event: Event, email: string): void {
    event.preventDefault();
    void this.run(
      () => this.account.requestLink(email),
      () => this.sentTo.set(email.trim()),
    );
  }

  /** Aplikacja z ekranu iPhone'a nie dzieli logowania z Safari, a tam otwiera się link z maila. */
  protected paste(event: Event, link: string): void {
    event.preventDefault();
    const token = /#token=([\w-]+)/.exec(link)?.[1];
    if (!token) {
      this.error.set('To nie jest link do logowania. Skopiuj cały link z ostatniego maila.');
      return;
    }
    this.token.set(token);
    this.verify();
  }

  protected verify(): void {
    void this.run(
      () => this.account.verify(this.token()!),
      () => this.reload(),
      () => this.token.set(null),
    );
  }

  protected async buy(): Promise<void> {
    if (!this.terms()) {
      this.error.set('Zaznacz zgodę na regulamin, żeby przejść do płatności.');
      this.document.defaultView?.scrollTo({ top: 0 });
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    const result = await this.account.checkout();
    if ('url' in result) {
      this.document.location.assign(result.url);
      return;
    }
    this.error.set(result.error);
    this.busy.set(false);
  }

  protected withdraw(o: OrderInfo): void {
    void this.run(
      () => this.account.withdraw(o.id),
      () => this.reload(),
    );
  }

  protected logout(): void {
    void this.run(
      () => this.account.logout(),
      () => this.reload(),
    );
  }

  protected remove(): void {
    const active = this.account.user()?.active;
    if (
      confirm(
        `Usunąć konto?${active ? ' Stracisz opłacony dostęp PRO bez zwrotu.' : ''} Tego nie da się cofnąć.`,
      )
    )
      void this.run(
        () => this.account.deleteAccount(),
        () => this.reload(),
      );
  }

  /** Pełne przeładowanie, żeby baza pytań i plan wczytały się od nowa. */
  private reload(): void {
    this.document.location.assign('/konto');
  }

  private async waitForPayment(): Promise<void> {
    this.waiting.set(true);
    for (let i = 0; i < 8 && this.account.user() && !this.account.user()!.active; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      await this.account.refresh();
    }
    this.waiting.set(false);
  }

  private async run(
    call: () => Promise<string | null>,
    done: () => void,
    failed: () => void = () => undefined,
  ): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    const error = await call();
    this.busy.set(false);
    this.error.set(error);
    if (error) failed();
    else done();
  }
}
