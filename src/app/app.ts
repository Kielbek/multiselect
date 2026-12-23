import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { PlanService } from './core/services/plan.service';
import { PaywallService } from './core/services/paywall.service';
import { QuestionBankService } from './core/services/question-bank.service';
import { StorageService } from './core/services/storage.service';
import { ThemeService } from './core/services/theme.service';
import { PaywallModalComponent } from './shared/components/paywall-modal/paywall-modal.component';
import { ProBadgeComponent } from './shared/ui/pro-badge.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, PaywallModalComponent, ProBadgeComponent],
  template: `
    <div class="flex min-h-dvh flex-col">
      @if (!focused()) {
        <header class="no-print bg-navy text-white">
          <div
            class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 lg:gap-x-6 pt-3 sm:px-6 lg:py-2"
          >
            <a
              routerLink="/"
              class="mr-auto flex min-h-11 items-center gap-2 font-semibold lg:mr-0"
            >
              <img src="favicon.svg" alt="" class="size-7 rounded ring-1 ring-white/20" />
              MultiSelect Trainer PRO
            </a>
            <div class="flex items-center gap-2 lg:order-last">
              @if (plan.isPro()) {
                <span class="tag bg-white/15 text-white max-sm:sr-only">{{
                  plan.isDemo() ? 'PRO · demo' : 'PRO'
                }}</span>
                @if (plan.isDemo()) {
                  <button
                    type="button"
                    class="min-h-11 px-2 text-sm text-white/80 underline hover:text-white"
                    (click)="plan.endDemo()"
                  >
                    Zakończ demo
                  </button>
                }
              } @else {
                <button
                  type="button"
                  class="min-h-11 rounded-md bg-white px-3 text-sm font-medium text-[#14284b] hover:bg-white/90"
                  (click)="paywall.open('fullBank')"
                >
                  <span class="max-sm:sr-only">Poznaj</span> PRO
                </button>
              }
              <button
                type="button"
                class="grid size-11 place-items-center rounded-md hover:bg-white/10"
                [attr.aria-label]="theme.dark() ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'"
                (click)="theme.toggle()"
              >
                <svg
                  viewBox="0 0 24 24"
                  class="size-5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  @if (theme.dark()) {
                    <circle cx="12" cy="12" r="4" />
                    <path
                      d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
                    />
                  } @else {
                    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
                  }
                </svg>
              </button>
            </div>
            <nav
              aria-label="Główna"
              class="relative -mx-4 flex w-screen overflow-x-auto px-2 lg:mx-0 lg:ml-auto lg:w-auto lg:px-0"
            >
              @for (link of links; track link.path) {
                <a
                  [routerLink]="link.path"
                  routerLinkActive="border-white! text-white!"
                  ariaCurrentWhenActive="page"
                  [routerLinkActiveOptions]="{ exact: true }"
                  class="flex min-h-11 items-center gap-1.5 border-b-2 border-transparent px-2.5 text-sm whitespace-nowrap text-white/80 hover:text-white"
                >
                  {{ link.label }}
                  @if (link.pro && !plan.isPro()) {
                    <app-pro-badge [locked]="true" />
                  }
                </a>
              }
            </nav>
          </div>
        </header>
      }

      @if (storage.failed()) {
        <p role="alert" class="no-print bg-warn-soft text-warn px-4 py-2 text-center text-sm">
          Przeglądarka nie zapisuje danych. Wyniki znikną po zamknięciu karty.
        </p>
      }

      <main class="flex-1">
        @if (bank.status() === 'error') {
          <div class="page">
            <div class="panel" role="alert">
              <h1 class="text-xl">Nie udało się wczytać bazy pytań</h1>
              <p class="text-muted mt-2">Sprawdź połączenie i spróbuj ponownie.</p>
              <button type="button" class="btn btn-primary mt-4" (click)="bank.load()">
                Wczytaj ponownie
              </button>
            </div>
          </div>
        } @else {
          <router-outlet />
        }
      </main>

      @if (!focused()) {
        <footer class="border-line text-muted border-t px-4 py-5 text-center text-sm">
          Niezależny materiał treningowy. Aplikacja nie jest powiązana z Policją ani z wydawcą testu
          MultiSelect.
          <a routerLink="/metodologia" class="no-print text-accent underline"
            >Metodologia i źródła</a
          >
        </footer>
      }
    </div>
    <app-paywall-modal />
  `,
})
export class App {
  protected readonly plan = inject(PlanService);
  protected readonly paywall = inject(PaywallService);
  protected readonly bank = inject(QuestionBankService);
  protected readonly storage = inject(StorageService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly links = [
    { path: '/', label: 'Pulpit', pro: false },
    { path: '/trening', label: 'Trening', pro: true },
    { path: '/powtorki', label: 'Do powtórki', pro: false },
    { path: '/rozmowa', label: 'Rozmowa', pro: true },
    { path: '/baza', label: 'Baza pytań', pro: false },
    { path: '/metodologia', label: 'Metodologia i źródła', pro: false },
  ];

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: '/' },
  );
  /** W trakcie sesji ukrywamy nawigację, żeby nic nie rozpraszało. */
  protected readonly focused = computed(() => this.url().startsWith('/sesja'));
}
