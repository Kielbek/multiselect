import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InstallService } from '../../core/services/install.service';
import { AccountService } from '../../core/services/account.service';
import { PlanService } from '../../core/services/plan.service';
import { ThemeService } from '../../core/services/theme.service';
import { IconComponent } from '../ui/icon.component';
import { ProBadgeComponent } from '../ui/pro-badge.component';

/** Dolny pasek na telefonie i tablecie. Pozostałe strony są w wysuwanym menu. */
@Component({
  selector: 'app-mobile-nav',
  imports: [RouterLink, RouterLinkActive, ProBadgeComponent, IconComponent],
  template: `
    <nav
      aria-label="Skróty"
      class="no-print border-line bg-surface fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul class="mx-auto grid max-w-lg grid-cols-5">
        @for (t of tabs; track t.path) {
          <li>
            <a
              [routerLink]="t.path"
              routerLinkActive="text-accent! nav-on"
              ariaCurrentWhenActive="page"
              class="text-muted nav-tab"
            >
              <app-icon class="h-7 w-14 rounded-full px-4 py-0.5" [name]="t.icon" />
              {{ t.label }}
            </a>
          </li>
        }
        <li>
          <button
            type="button"
            class="text-muted nav-tab w-full"
            aria-haspopup="dialog"
            (click)="sheet.showModal()"
          >
            <app-icon class="h-7 w-14 rounded-full px-4 py-0.5" name="menu" />
            Menu
          </button>
        </li>
      </ul>
    </nav>

    <dialog
      #sheet
      class="sheet bg-surface text-ink"
      aria-labelledby="menu-title"
      (click)="$event.target === sheet && sheet.close()"
    >
      <div class="px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div class="flex items-center justify-between">
          <h2 id="menu-title" class="text-lg">Menu</h2>
          <button
            type="button"
            class="-mr-2 grid size-11 place-items-center"
            aria-label="Zamknij menu"
            (click)="sheet.close()"
          >
            <app-icon class="size-6" name="close" />
          </button>
        </div>
        @if (account.user(); as user) {
          <a routerLink="/konto" class="btn mt-2 w-full">Moje konto</a>
          <p class="text-muted mt-2 truncate text-center text-sm">{{ user.email }}</p>
        } @else {
          <div class="mt-2 grid grid-cols-2 gap-3">
            <a routerLink="/konto" class="btn btn-primary">Zaloguj się</a>
            <a routerLink="/konto" [queryParams]="{ tryb: 'nowe' }" class="btn">Załóż konto</a>
          </div>
        }
        <ul class="divide-line border-line mt-4 divide-y border-t">
          @for (l of more; track l.path) {
            <li>
              <a
                [routerLink]="l.path"
                routerLinkActive="text-accent! font-medium"
                ariaCurrentWhenActive="page"
                class="flex min-h-12 items-center justify-between gap-3"
              >
                {{ l.label }}
                @if (l.pro && !plan.isPro()) {
                  <app-pro-badge [locked]="true" />
                }
              </a>
            </li>
          }
          <li class="sm:hidden">
            <button
              type="button"
              class="flex min-h-12 w-full items-center justify-between"
              (click)="theme.toggle()"
            >
              {{ theme.dark() ? 'Włącz jasny motyw' : 'Włącz ciemny motyw' }}
              <app-icon [name]="theme.dark() ? 'sun' : 'moon'" />
            </button>
          </li>
        </ul>
        @if (install.mode() === 'button') {
          <button
            type="button"
            class="btn btn-primary mt-4 w-full"
            (click)="sheet.close(); install.install()"
          >
            Zainstaluj aplikację
          </button>
        } @else if (install.mode() === 'ios') {
          <p class="bg-sunken mt-4 rounded-md p-3 text-sm">
            Aplikacja na ekranie głównym: wybierz w Safari „Udostępnij”, a potem „Do ekranu
            początkowego”.
          </p>
        }
      </div>
    </dialog>
  `,
})
export class MobileNavComponent {
  protected readonly account = inject(AccountService);
  protected readonly theme = inject(ThemeService);
  protected readonly plan = inject(PlanService);
  protected readonly install = inject(InstallService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('sheet');

  protected readonly tabs = [
    { path: '/pulpit', label: 'Pulpit', icon: 'home' },
    { path: '/trening', label: 'Trening', icon: 'training' },
    { path: '/powtorki', label: 'Powtórki', icon: 'repeat' },
    { path: '/poradniki', label: 'Poradniki', icon: 'book' },
  ] as const;
  protected readonly more = [
    { path: '/rekrutacja', label: 'Moja rekrutacja', pro: false },
    { path: '/cennik', label: 'Cennik', pro: false },
    { path: '/rozmowa', label: 'Rozmowa z psychologiem', pro: true },
    { path: '/baza', label: 'Baza pytań', pro: false },
    { path: '/nabor-do-policji-wojewodztwa', label: 'Mapa komend', pro: false },
    { path: '/kalkulator-punktow-policja', label: 'Kalkulator punktów', pro: false },
    { path: '/quiz-stanowiska-w-policji', label: 'Quiz o stanowiskach', pro: false },
    { path: '/jednostki', label: 'Jednostki', pro: false },
    { path: '/o-nas', label: 'O nas', pro: false },
    { path: '/metodologia', label: 'Metodologia i źródła', pro: false },
  ];

  constructor() {
    // Każde przejście zamyka menu, także przycisk „wstecz” w telefonie.
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((e) => {
        const dialog = this.dialog()?.nativeElement;
        if (e instanceof NavigationStart && dialog?.open) dialog.close();
      });
  }
}
