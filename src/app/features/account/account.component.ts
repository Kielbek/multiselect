import { DatePipe } from '@angular/common';
import { Component, DOCUMENT, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService, OrderInfo, zl } from '../../core/services/account.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { SyncComponent } from './sync.component';
import { RemindersComponent } from './reminders.component';
import { PRO_BENEFITS } from '../../shared/ui/format';

/** Powody nieudanego logowania z `server/google.ts`. */
const GOOGLE: Record<string, string> = {
  anulowano:
    'Logowanie przez Google zostało przerwane. Spróbuj ponownie albo użyj linku na e-mail.',
  adres:
    'Google nie potwierdza, że ten adres należy do Ciebie. Wpisz go niżej, a wyślemy link do logowania.',
  blad: 'Nie udało się zalogować przez Google. Spróbuj ponownie albo użyj linku na e-mail.',
};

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
              Konto jest potrzebne do planu PRO, przypomnień i nauki na kilku urządzeniach. Nie
              musisz wymyślać hasła.
            </p>
            @if (account.google()) {
              <!-- Zwykły odnośnik: serwer od razu przekierowuje do Google. Wygląd według zasad Google. -->
              <a
                href="/api/auth/google"
                class="mt-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-md border border-[#747775] bg-white px-4 font-medium text-[#1f1f1f] hover:bg-[#f2f2f2] dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#1f1f20]"
              >
                <svg viewBox="0 0 48 48" class="size-5 shrink-0" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                Zaloguj się przez Google
              </a>
              <p class="text-muted mt-5 flex items-center gap-3 text-sm">
                <span class="border-line flex-1 border-t"></span>albo link na e-mail<span
                  class="border-line flex-1 border-t"
                ></span>
              </p>
            }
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
    const google = GOOGLE[new URLSearchParams(location.hash.slice(1)).get('google') ?? ''];
    if (google) {
      this.error.set(google);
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
