import { NgTemplateOutlet, ViewportScroller } from '@angular/common';
import { Component, DOCUMENT, afterNextRender, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { SITE } from './core/config/site.config';
import { AccountService } from './core/services/account.service';
import { PlanService } from './core/services/plan.service';
import { PaywallService } from './core/services/paywall.service';
import { QuestionBankService } from './core/services/question-bank.service';
import { StorageService } from './core/services/storage.service';
import { InstallService } from './core/services/install.service';
import { ThemeService } from './core/services/theme.service';
import { PaywallModalComponent } from './shared/components/paywall-modal/paywall-modal.component';
import { MobileNavComponent } from './shared/components/mobile-nav.component';
import { EmptyStateComponent } from './shared/ui/empty-state.component';
import { SkeletonComponent, SkeletonKind } from './shared/ui/skeleton.component';
import { IconComponent } from './shared/ui/icon.component';
import STATS from '../content/stats.json';
import { ProBadgeComponent } from './shared/ui/pro-badge.component';

/** Widoki bez gotowego HTML-u. Strony z treścią są już w pliku, więc szkieletu nie potrzebują. */
const SKELETONS: Record<string, SkeletonKind> = {
  pulpit: 'dashboard',
  sesja: 'question',
  trening: 'form',
  powtorki: 'list',
  rozmowa: 'form',
  baza: 'list',
  raport: 'report',
  rekrutacja: 'list',
};

@Component({
  selector: 'app-root',
  imports: [
    NgTemplateOutlet,
    IconComponent,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    PaywallModalComponent,
    ProBadgeComponent,
    MobileNavComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    @if (navigating()) {
      <div class="loading-bar no-print" aria-hidden="true"></div>
    }
    <ng-template #themeButton>
      <button
        type="button"
        class="hover:bg-sunken grid size-11 shrink-0 place-items-center rounded-md"
        [attr.aria-label]="theme.dark() ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'"
        (click)="theme.toggle()"
      >
        <app-icon [name]="theme.dark() ? 'sun' : 'moon'" />
      </button>
    </ng-template>
    <ng-template #logo>
      <a
        routerLink="/"
        aria-label="KursDoPolicji.pl, strona główna"
        class="flex min-h-11 items-center gap-2.5"
      >
        <img
          src="/logo.svg"
          width="595"
          height="98"
          alt=""
          class="w-[clamp(150px,17vw,205px)] max-w-full dark:hidden"
        />
        <img
          src="/logo-dark.svg"
          width="595"
          height="98"
          alt=""
          class="hidden w-[clamp(150px,17vw,205px)] max-w-full dark:block"
        />
      </a>
    </ng-template>

    <div class="flex min-h-dvh">
      @if (shell()) {
        <aside
          class="no-print bg-surface border-line sticky top-0 flex h-dvh w-60 border-r shrink-0 flex-col overflow-y-auto px-3 py-4 max-lg:hidden"
        >
          <div class="px-2"><ng-container [ngTemplateOutlet]="logo" /></div>
          <nav aria-label="Główna" class="mt-5 space-y-6">
            @for (group of sideLinks; track group.name) {
              <div>
                <p class="text-muted px-3 text-xs">{{ group.name }}</p>
                <ul class="mt-1.5 space-y-0.5">
                  @for (link of group.links; track link.path) {
                    <li>
                      <a
                        [routerLink]="link.path"
                        routerLinkActive="side-on"
                        ariaCurrentWhenActive="page"
                        class="side-link"
                      >
                        {{ link.label }}
                        @if (link.pro && !plan.isPro()) {
                          <app-pro-badge class="ml-auto" [locked]="true" />
                        }
                      </a>
                    </li>
                  }
                </ul>
              </div>
            }
          </nav>
          <div class="mt-auto space-y-3 pt-6">
            @if (!plan.isPro()) {
              <div class="border-line border-t px-3 pt-4 text-sm">
                <p class="font-medium">Masz plan darmowy</p>
                <p class="text-muted mt-0.5">{{ stats.free }} z {{ stats.all }} pytań</p>
                <button type="button" class="btn mt-3 w-full" (click)="paywall.open('fullBank')">
                  Poznaj PRO
                </button>
              </div>
            } @else if (plan.isDemo()) {
              <div class="border-line border-t px-3 pt-4 text-sm">
                <p class="font-medium">Trwa demo PRO</p>
                <button type="button" class="btn mt-3 w-full" (click)="plan.endDemo()">
                  Zakończ demo
                </button>
              </div>
            }
            @if (install.mode() === 'button') {
              <button type="button" class="side-link w-full" (click)="install.install()">
                Zainstaluj aplikację
              </button>
            }
            <div class="flex items-center gap-1">
              <a
                routerLink="/konto"
                [routerLinkActive]="account.user() ? 'side-on' : ''"
                ariaCurrentWhenActive="page"
                class="min-h-11 flex-1"
                [class]="account.user() ? 'side-link' : 'btn btn-primary'"
              >
                {{ account.label() }}
                @if (plan.isPro() && !plan.isDemo()) {
                  <app-pro-badge class="ml-auto" />
                }
              </a>
              <ng-container [ngTemplateOutlet]="themeButton" />
            </div>
          </div>
        </aside>
      }
      <div
        class="flex min-w-0 flex-1 flex-col"
        [class]="focused() ? '' : 'max-lg:pb-[calc(3.5rem+env(safe-area-inset-bottom))]'"
      >
        @if (!focused()) {
          <header
            class="no-print bg-surface border-line sticky top-0 z-10 border-b"
            [class.lg:hidden]="shell()"
          >
            <div class="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6 lg:h-18">
              <ng-container [ngTemplateOutlet]="logo" />
              <nav
                aria-label="Strony"
                class="ml-4 flex gap-1 whitespace-nowrap max-lg:hidden xl:ml-8"
              >
                @for (link of siteLinks; track link.path) {
                  <a
                    [routerLink]="link.path"
                    routerLinkActive="side-on"
                    ariaCurrentWhenActive="page"
                    class="side-link"
                    >{{ link.label }}</a
                  >
                }
              </nav>
              <div class="ml-auto flex items-center gap-1.5">
                @if (plan.isDemo()) {
                  <button
                    type="button"
                    class="text-muted hover:text-ink min-h-11 px-2 text-sm leading-tight underline max-sm:w-min"
                    (click)="plan.endDemo()"
                  >
                    Zakończ demo
                  </button>
                } @else if (shell() && !plan.isPro()) {
                  <button
                    type="button"
                    class="btn gap-1 whitespace-nowrap"
                    [class.max-sm:hidden]="!account.user()"
                    (click)="paywall.open('fullBank')"
                  >
                    <span class="max-sm:sr-only">Poznaj</span> PRO
                  </button>
                }
                <!-- Na telefonie zmiana motywu jest w menu, żeby zmieścić logowanie. -->
                <div class="max-sm:hidden">
                  <ng-container [ngTemplateOutlet]="themeButton" />
                </div>
                <a routerLink="/konto" class="btn whitespace-nowrap">{{ account.label() }}</a>
                @if (!shell()) {
                  <a routerLink="/testy" class="btn btn-primary whitespace-nowrap max-sm:hidden"
                    >Zacznij test</a
                  >
                }
              </div>
            </div>
          </header>
        }

        @if (install.offline() && shell()) {
          <p role="status" class="no-print bg-sunken px-4 py-2 text-center text-sm">
            Brak internetu. Nauka działa dalej na zapisanych pytaniach.
          </p>
        }
        @if (storage.failed()) {
          <p role="alert" class="no-print bg-warn-soft text-warn px-4 py-2 text-center text-sm">
            Przeglądarka nie zapisuje danych. Wyniki znikną po zamknięciu karty.
          </p>
        }

        <main class="flex-1">
          @if (bank.status() === 'error' && trainer()) {
            <div class="page">
              <app-empty art="plug" role="alert">
                <h1 class="text-xl">Nie udało się wczytać bazy pytań</h1>
                <p class="text-muted mt-2">Sprawdź połączenie i spróbuj ponownie.</p>
                <button type="button" class="btn btn-primary mt-4" (click)="reload()">
                  Wczytaj ponownie
                </button>
              </app-empty>
            </div>
          } @else {
            @if (skeleton(); as kind) {
              <app-skeleton class="min-h-dvh" [kind]="kind" />
            }
            <div [class.hidden]="skeleton()"><router-outlet /></div>
          }
        </main>

        @if (!focused()) {
          <ng-template #tiktokIcon>
            <svg viewBox="0 0 24 24" class="size-4 shrink-0" fill="currentColor" aria-hidden="true">
              <path
                d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"
              />
            </svg>
          </ng-template>
          <footer class="border-line no-print border-t">
            @if (!shell()) {
              <div
                class="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 text-sm sm:grid-cols-3 sm:px-6 lg:grid-cols-4"
              >
                <div class="col-span-full lg:col-span-1">
                  <ng-container [ngTemplateOutlet]="logo" />
                  <p class="text-muted mt-2 max-w-52 leading-relaxed">
                    Przygotowanie do służby w Policji
                  </p>
                  <a
                    [href]="tiktok"
                    target="_blank"
                    rel="noopener me"
                    class="text-muted hover:text-ink inline-flex min-h-11 items-center gap-2 hover:underline mt-2"
                  >
                    <ng-container [ngTemplateOutlet]="tiktokIcon" />TikTok<span class="sr-only">
                      (nowa karta)</span
                    ></a
                  >
                </div>
                @for (group of footer; track group.name) {
                  <nav [attr.aria-label]="group.name">
                    <h2 class="font-semibold">{{ group.name }}</h2>
                    <ul class="mt-2">
                      @for (link of group.links; track link.path) {
                        <li>
                          <a
                            [routerLink]="link.path"
                            class="text-muted hover:text-ink inline-flex min-h-9 items-center hover:underline"
                            >{{ link.label }}</a
                          >
                        </li>
                      }
                    </ul>
                  </nav>
                }
              </div>
            } @else {
              <ul class="flex flex-wrap justify-center gap-x-6 px-4 pt-3 text-sm">
                @for (link of footer[2].links.slice(1); track link.path) {
                  <li>
                    <a
                      [routerLink]="link.path"
                      class="text-muted hover:text-ink inline-flex min-h-11 items-center hover:underline"
                      >{{ link.label }}</a
                    >
                  </li>
                }
                <li>
                  <a
                    [href]="tiktok"
                    target="_blank"
                    rel="noopener me"
                    class="text-muted hover:text-ink inline-flex min-h-11 items-center gap-2 hover:underline"
                  >
                    <ng-container [ngTemplateOutlet]="tiktokIcon" />TikTok<span class="sr-only">
                      (nowa karta)</span
                    ></a
                  >
                </li>
              </ul>
            }
            <p class="text-muted px-4 pt-2 pb-6 text-center text-sm">
              Niezależny materiał treningowy. Aplikacja nie jest powiązana z Policją ani z wydawcą
              testu MultiSelect.
            </p>
          </footer>
        }
      </div>
    </div>
    @if (!focused()) {
      <app-mobile-nav />
    }
    <app-paywall-modal />
  `,
})
export class App {
  protected readonly account = inject(AccountService);
  protected readonly plan = inject(PlanService);
  protected readonly paywall = inject(PaywallService);
  protected readonly bank = inject(QuestionBankService);
  protected readonly storage = inject(StorageService);
  protected readonly theme = inject(ThemeService);
  protected readonly install = inject(InstallService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  protected readonly stats = STATS;
  protected readonly siteLinks = [
    { path: '/testy', label: 'Testy' },
    { path: '/poradniki', label: 'Poradniki' },
    { path: '/jednostki', label: 'Jednostki' },
    { path: '/nabor-do-policji-wojewodztwa', label: 'Mapa komend' },
    { path: '/kalkulator-punktow-policja', label: 'Kalkulator' },
    { path: '/cennik', label: 'Cennik' },
  ];
  protected readonly sideLinks: {
    name: string;
    links: { path: string; label: string; pro?: boolean }[];
  }[] = [
    {
      name: 'Nauka',
      links: [
        { path: '/pulpit', label: 'Pulpit' },
        { path: '/testy', label: 'Testy' },
        { path: '/powtorki', label: 'Powtórki' },
        { path: '/rozmowa', label: 'Próbna rozmowa', pro: true },
        { path: '/baza', label: 'Baza pytań' },
      ],
    },
    {
      name: 'Rekrutacja',
      links: [
        { path: '/rekrutacja', label: 'Moja rekrutacja' },
        { path: '/poradniki', label: 'Poradniki' },
        { path: '/jednostki', label: 'Jednostki' },
        { path: '/nabor-do-policji-wojewodztwa', label: 'Mapa komend' },
        { path: '/kalkulator-punktow-policja', label: 'Kalkulator punktów' },
        { path: '/quiz-stanowiska-w-policji', label: 'Quiz o stanowiskach' },
      ],
    },
  ];
  protected readonly tiktok = SITE.tiktok;
  protected readonly footer = [
    {
      name: 'Rekrutacja',
      links: [
        { path: '/poradniki/jak-dostac-sie-do-policji', label: 'Krok po kroku' },
        { path: '/poradniki/test-wiedzy-do-policji', label: 'Test wiedzy' },
        { path: '/poradniki/test-multiselect-policja', label: 'Test MultiSelect' },
        { path: '/poradniki/test-sprawnosci-fizycznej-policja', label: 'Test sprawności' },
        { path: '/nabor-do-policji-wojewodztwa', label: 'Mapa komend' },
        { path: '/kalkulator-punktow-policja', label: 'Kalkulator punktów' },
        { path: '/quiz-stanowiska-w-policji', label: 'Quiz o stanowiskach' },
        { path: '/poradniki', label: 'Wszystkie poradniki' },
      ],
    },
    {
      name: 'Jednostki',
      links: [
        { path: '/jednostki/cbzc', label: 'CBZC' },
        { path: '/jednostki/cbsp', label: 'CBŚP' },
        { path: '/jednostki/boa-kontrterrorysci', label: 'BOA' },
        { path: '/jednostki/straz-graniczna', label: 'Straż Graniczna' },
      ],
    },
    {
      name: 'Aplikacja',
      links: [
        { path: '/testy', label: 'Testy' },
        { path: '/cennik', label: 'Cennik' },
        { path: '/pomoc', label: 'Pomoc' },
        { path: '/kontakt', label: 'Kontakt' },
        { path: '/o-nas', label: 'O nas' },
        { path: '/metodologia', label: 'Metodologia i źródła' },
        { path: '/regulamin', label: 'Regulamin' },
        { path: '/prywatnosc', label: 'Polityka prywatności' },
      ],
    },
  ];

  private readonly visited = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: null },
  );
  /** Adres, do którego idziemy, a poza nawigacją adres bieżący. */
  private readonly target = computed(() => {
    const going = this.router.currentNavigation()?.extractedUrl.toString();
    return going ?? this.visited() ?? this.document.location.pathname;
  });
  /** Pasek postępu dopiero po pierwszym widoku, bo gotowy HTML go nie zawiera. */
  protected readonly navigating = computed(
    () => this.visited() !== null && this.router.currentNavigation() !== null,
  );
  protected readonly skeleton = computed<SkeletonKind | null>(() => {
    if (this.visited() !== null && !this.router.currentNavigation()) return null;
    if (this.visited() !== null && this.bank.status() === 'ready') return null;
    if (this.bank.status() === 'error') return null;
    return SKELETONS[this.target().split(/[/?#]/)[1]] ?? null;
  });
  private readonly url = computed(() =>
    this.skeleton() ? this.target() : (this.visited() ?? this.target()),
  );
  protected readonly trainer = computed(() =>
    /^\/(pulpit|trening|sesja|powtorki|raport|rozmowa|baza)/.test(this.url()),
  );
  /** Widoki aplikacji mają na komputerze pasek boczny, a strony z treścią nagłówek. */
  protected readonly shell = computed(
    () => !this.focused() && (this.trainer() || /^\/(konto|rekrutacja|testy)/.test(this.url())),
  );
  /** W trakcie sesji ukrywamy nawigację, żeby nic nie rozpraszało. */
  protected readonly focused = computed(() => this.url().startsWith('/sesja'));

  constructor() {
    // Nagłówek strony jest przyklejony, więc cel linku „#” musi stanąć pod nim.
    inject(ViewportScroller).setOffset([0, 80]);
    afterNextRender(() => void this.account.ensure());
    effect(() => {
      if (this.shell()) this.install.start();
    });
  }

  protected reload(): void {
    this.document.location.reload();
  }
}
