import { Component, DOCUMENT, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../core/services/account.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

type Mode = 'login' | 'new' | 'forgot';
const TITLES: Record<Mode, string> = {
  login: 'Zaloguj się',
  new: 'Załóż konto',
  forgot: 'Ustaw nowe hasło',
};

/** Logowanie hasłem lub przez Google oraz ustawienie hasła po kliknięciu w link z maila. */
@Component({
  selector: 'app-login',
  imports: [RouterLink, EmptyStateComponent],
  template: `
    @if (error(); as text) {
      <p role="alert" class="bg-bad-soft text-bad mb-5 rounded-md p-4">{{ text }}</p>
    }
    <section class="panel max-w-xl" aria-labelledby="login">
      @if (link()) {
        <h2 id="login" class="text-xl">Ustaw hasło</h2>
        <p class="text-muted mt-2">Co najmniej 10 znaków. Dobre hasło to na przykład trzy słowa.</p>
        <form class="mt-5 space-y-4" (submit)="save($event, password.value)">
          <label class="block">
            <span class="text-sm">Nowe hasło</span>
            <input
              #password
              [type]="visible() ? 'text' : 'password'"
              name="new-password"
              autocomplete="new-password"
              required
              minlength="10"
              maxlength="128"
              class="field mt-1 text-base"
            />
          </label>
          <label class="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              class="accent-accent size-4"
              [checked]="visible()"
              (change)="visible.set(!visible())"
            />
            Pokaż hasło
          </label>
          <button type="submit" class="btn btn-primary w-full text-base" [disabled]="busy()">
            {{ busy() ? 'Zapisuję…' : 'Zapisz i zaloguj' }}
          </button>
        </form>
        <button
          type="button"
          class="text-accent mt-3 min-h-11 text-sm underline"
          (click)="show('forgot')"
        >
          Wyślij nowy link
        </button>
      } @else if (sentTo(); as email) {
        <app-empty art="mail">
          <h2 id="login" class="text-lg">Sprawdź pocztę</h2>
          <p class="mt-2" role="status">
            Wysłaliśmy link na <strong class="break-all">{{ email }}</strong>. Kliknij go i ustaw
            hasło. Link działa 15 minut. Jeśli go nie widać, zajrzyj do spamu.
          </p>
          <button type="button" class="btn mt-4" (click)="sentTo.set(null)">Zmień adres</button>
        </app-empty>
      } @else {
        @if (mode() !== 'forgot') {
          <div class="bg-sunken grid grid-cols-2 gap-1 rounded-md p-1">
            @for (m of tabs; track m) {
              <button
                type="button"
                class="min-h-11 rounded-md font-medium"
                [class]="mode() === m ? 'bg-surface shadow-sm' : 'text-muted hover:text-ink'"
                [attr.aria-pressed]="mode() === m"
                (click)="show(m)"
              >
                {{ titles[m] }}
              </button>
            }
          </div>
        }
        <h2 id="login" class="text-xl" [class.sr-only]="mode() !== 'forgot'">
          {{ titles[mode()] }}
        </h2>
        @if (mode() !== 'forgot' && account.google()) {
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
            {{ mode() === 'new' ? 'Załóż konto przez Google' : 'Zaloguj się przez Google' }}
          </a>
          <p class="text-muted mt-5 flex items-center gap-3 text-sm">
            <span class="border-line flex-1 border-t"></span>albo<span
              class="border-line flex-1 border-t"
            ></span>
          </p>
        }
        @if (mode() === 'login') {
          <form class="mt-5 space-y-4" (submit)="login($event, email.value, password.value)">
            <label class="block">
              <span class="text-sm">Adres e-mail</span>
              <input
                #email
                type="email"
                name="email"
                autocomplete="username"
                required
                class="field mt-1 text-base"
              />
            </label>
            <label class="block">
              <span class="text-sm">Hasło</span>
              <input
                #password
                type="password"
                name="password"
                autocomplete="current-password"
                required
                class="field mt-1 text-base"
              />
            </label>
            <button type="submit" class="btn btn-primary w-full text-base" [disabled]="busy()">
              {{ busy() ? 'Loguję…' : 'Zaloguj się' }}
            </button>
          </form>
          <button
            type="button"
            class="text-accent mt-3 min-h-11 text-sm underline"
            (click)="show('forgot')"
          >
            Nie pamiętam hasła
          </button>
          <p class="border-line text-muted mt-3 border-t pt-4 text-sm">
            Darmowy trening działa bez konta. Konto jest potrzebne do planu PRO, przypomnień i nauki
            na kilku urządzeniach.
          </p>
        } @else {
          <p class="text-muted mt-4">
            {{
              mode() === 'new'
                ? 'Wyślemy link, żeby sprawdzić adres. Po kliknięciu ustawisz hasło.'
                : 'Podaj adres konta. Wyślemy link, po którym ustawisz nowe hasło.'
            }}
          </p>
          <form class="mt-4 space-y-4" (submit)="request($event, email.value)">
            <label class="block">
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
            <button type="submit" class="btn btn-primary w-full text-base" [disabled]="busy()">
              {{ busy() ? 'Wysyłam…' : 'Wyślij link' }}
            </button>
          </form>
          @if (mode() === 'new') {
            <p class="text-muted mt-3 text-sm">
              Zakładając konto, akceptujesz
              <a routerLink="/regulamin" class="text-accent underline">regulamin</a>. Jak używamy
              Twoich danych, opisuje
              <a routerLink="/prywatnosc" class="text-accent underline">polityka prywatności</a>.
            </p>
          }
          @if (mode() === 'forgot') {
            <button
              type="button"
              class="text-accent mt-2 min-h-11 text-sm underline"
              (click)="show('login')"
            >
              Wróć do logowania
            </button>
          }
        }
      }
    </section>
  `,
})
export class LoginComponent {
  /** Jednorazowy kod z linku w mailu. */
  readonly token = input<string | null>(null);
  /** Powód nieudanego logowania przez Google. */
  readonly problem = input<string | null>(null);

  /** Zacznij od zakładania konta. */
  readonly create = input(false);

  protected readonly account = inject(AccountService);
  private readonly document = inject(DOCUMENT);
  protected readonly titles = TITLES;
  protected readonly tabs = ['login', 'new'] as const;
  protected readonly link = linkedSignal(() => this.token());
  protected readonly error = linkedSignal(() => this.problem());
  protected readonly mode = linkedSignal<Mode>(() => (this.create() ? 'new' : 'login'));
  protected readonly sentTo = signal<string | null>(null);
  protected readonly visible = signal(false);
  protected readonly busy = signal(false);

  protected show(mode: Mode): void {
    this.link.set(null);
    this.error.set(null);
    this.mode.set(mode);
  }

  protected login(event: Event, email: string, password: string): void {
    void this.run(event, () => this.account.login(email, password), this.reload);
  }

  protected request(event: Event, email: string): void {
    void this.run(
      event,
      () => this.account.requestLink(email),
      () => this.sentTo.set(email.trim()),
    );
  }

  protected save(event: Event, password: string): void {
    void this.run(event, () => this.account.setPassword(this.link()!, password), this.reload);
  }

  /** Pełne przeładowanie, żeby baza pytań i plan wczytały się od nowa. */
  private readonly reload = () => this.document.location.assign('/konto');

  private async run(
    event: Event,
    call: () => Promise<string | null>,
    done: () => void,
  ): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    const error = await call();
    this.busy.set(false);
    this.error.set(error);
    if (!error) done();
  }
}
