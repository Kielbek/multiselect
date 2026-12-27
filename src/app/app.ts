import { NgTemplateOutlet, ViewportScroller } from '@angular/common';
import { Component, DOCUMENT, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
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
        aria-label="Naboro, strona główna"
        class="flex min-h-11 items-center gap-2.5"
      >
        <img src="/favicon.svg" alt="" class="size-8" />
        <svg
          viewBox="0 0 334.6 75.0"
          class="h-[1.1rem] w-auto"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            d="M0 73V18.2H12.7V41.8H11.8Q11.8 33.3 14 27.7Q16.2 22.1 20.5 19.3Q24.9 16.5 31.2 16.5H31.9Q41.5 16.5 46.6 22.8Q51.7 29 51.7 41.7V73H35.6V40.8Q35.6 36.4 33 33.6Q30.5 30.8 26 30.8Q21.5 30.8 18.8 33.7Q16.1 36.5 16.1 41.1V73ZM92.8 73V56.8H90.2V39.2Q90.2 35 88.2 32.9Q86.1 30.8 81.8 30.8Q79.6 30.8 76 30.9Q72.4 31 68.5 31.2Q64.7 31.4 61.6 31.6V18.1Q64 17.9 67 17.7Q70.1 17.5 73.4 17.4Q76.8 17.3 79.6 17.3Q88 17.3 93.8 19.7Q99.6 22.1 102.5 26.9Q105.5 31.8 105.5 39.4V73ZM75.3 74.4Q69.5 74.4 65 72.3Q60.6 70.2 58.1 66.3Q55.6 62.4 55.6 56.8Q55.6 50.8 58.7 46.9Q61.8 43.1 67.4 41.3Q72.9 39.4 80.3 39.4H91.9V48.3H80.2Q76 48.3 73.7 50.4Q71.4 52.5 71.4 55.9Q71.4 59.2 73.7 61.3Q76 63.4 80.2 63.4Q82.8 63.4 85 62.4Q87.2 61.5 88.6 59.1Q90 56.8 90.2 52.8L94 56.7Q93.5 62.4 91.2 66.3Q89 70.2 85 72.3Q81.1 74.4 75.3 74.4ZM147.4 74.8Q140.6 74.8 135.5 72Q130.5 69.2 127.6 63.7Q124.7 58.3 124.5 50.5H126.3V73H113.6V0H129.7V37.1L125.8 41.9Q126.1 33.6 129 28Q131.9 22.3 136.9 19.5Q141.8 16.6 148.2 16.6Q153.9 16.6 158.4 18.7Q163 20.8 166.2 24.5Q169.4 28.2 171.1 33.3Q172.8 38.4 172.8 44.4V46.6Q172.8 52.6 171.1 57.7Q169.4 62.9 166 66.7Q162.7 70.5 157.9 72.7Q153.2 74.8 147.4 74.8ZM143.2 61.5Q147.2 61.5 150.3 59.4Q153.4 57.4 155.1 53.8Q156.8 50.1 156.8 45.5Q156.8 40.8 155.1 37.3Q153.3 33.8 150.3 31.9Q147.3 29.9 143.2 29.9Q139.5 29.9 136.3 31.6Q133.2 33.3 131.2 36.5Q129.2 39.6 129.2 44.1V47.8Q129.2 52.1 131.3 55.2Q133.4 58.2 136.6 59.8Q139.8 61.5 143.2 61.5ZM205.2 75Q198 75 192.4 72.7Q186.8 70.5 182.9 66.5Q179 62.6 177 57.6Q175 52.5 175 46.9V44.6Q175 38.9 177.1 33.7Q179.2 28.6 183.1 24.7Q187 20.8 192.6 18.5Q198.2 16.3 205.2 16.3Q212.2 16.3 217.8 18.5Q223.3 20.8 227.2 24.7Q231.2 28.6 233.3 33.7Q235.4 38.9 235.4 44.6V46.9Q235.4 52.5 233.4 57.6Q231.4 62.6 227.5 66.5Q223.6 70.5 218 72.7Q212.4 75 205.2 75ZM205.2 61.4Q209.8 61.4 213 59.4Q216.1 57.4 217.7 53.8Q219.3 50.2 219.3 45.8Q219.3 41.1 217.6 37.6Q216 34 212.8 31.9Q209.7 29.8 205.2 29.8Q200.7 29.8 197.6 31.9Q194.4 34 192.7 37.6Q191.1 41.1 191.1 45.8Q191.1 50.2 192.7 53.8Q194.3 57.4 197.4 59.4Q200.6 61.4 205.2 61.4ZM241 73V18.2H253.7V41.8H253.4Q253.4 30.1 258.4 23.8Q263.3 17.5 272.7 17.5H274.8V31.3H270.8Q264.2 31.3 260.6 34.9Q257.1 38.4 257.1 45.1V73ZM304.4 75Q297.2 75 291.6 72.7Q286 70.5 282.1 66.5Q278.2 62.6 276.2 57.6Q274.2 52.5 274.2 46.9V44.6Q274.2 38.9 276.3 33.7Q278.4 28.6 282.3 24.7Q286.2 20.8 291.8 18.5Q297.4 16.3 304.4 16.3Q311.4 16.3 317 18.5Q322.5 20.8 326.5 24.7Q330.4 28.6 332.5 33.7Q334.6 38.9 334.6 44.6V46.9Q334.6 52.5 332.6 57.6Q330.6 62.6 326.7 66.5Q322.8 70.5 317.2 72.7Q311.6 75 304.4 75ZM304.4 61.4Q309 61.4 312.2 59.4Q315.3 57.4 316.9 53.8Q318.5 50.2 318.5 45.8Q318.5 41.1 316.8 37.6Q315.2 34 312 31.9Q308.9 29.8 304.4 29.8Q299.9 29.8 296.8 31.9Q293.6 34 291.9 37.6Q290.2 41.1 290.2 45.8Q290.2 50.2 291.9 53.8Q293.5 57.4 296.6 59.4Q299.8 61.4 304.4 61.4Z"
          />
        </svg>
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
                routerLinkActive="side-on"
                ariaCurrentWhenActive="page"
                class="side-link min-h-11 flex-1"
              >
                Konto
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
                    (click)="paywall.open('fullBank')"
                  >
                    <span class="max-sm:sr-only">Poznaj</span> PRO
                  </button>
                }
                <ng-container [ngTemplateOutlet]="themeButton" />
                @if (!shell()) {
                  <a routerLink="/konto" class="side-link min-h-11 max-lg:hidden">Konto</a>
                  <a routerLink="/pulpit" class="btn btn-primary whitespace-nowrap max-sm:hidden"
                    >Otwórz trening</a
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
        { path: '/trening', label: 'Trening', pro: true },
        { path: '/powtorki', label: 'Powtórki' },
        { path: '/rozmowa', label: 'Rozmowa', pro: true },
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
        { path: '/pulpit', label: 'Trening' },
        { path: '/cennik', label: 'Cennik' },
        { path: '/pomoc', label: 'Pomoc' },
        { path: '/metodologia', label: 'Metodologia i źródła' },
        { path: '/regulamin', label: 'Regulamin' },
        { path: '/prywatnosc', label: 'Prywatność' },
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
    () => !this.focused() && (this.trainer() || /^\/(konto|rekrutacja)/.test(this.url())),
  );
  /** W trakcie sesji ukrywamy nawigację, żeby nic nie rozpraszało. */
  protected readonly focused = computed(() => this.url().startsWith('/sesja'));

  constructor() {
    // Nagłówek strony jest przyklejony, więc cel linku „#” musi stanąć pod nim.
    inject(ViewportScroller).setOffset([0, 80]);
    effect(() => {
      if (this.shell()) this.install.start();
    });
  }

  protected reload(): void {
    this.document.location.reload();
  }
}
