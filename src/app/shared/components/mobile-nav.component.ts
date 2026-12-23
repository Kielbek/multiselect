import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PlanService } from '../../core/services/plan.service';
import { ProBadgeComponent } from '../ui/pro-badge.component';

/** Dolny pasek na telefonie i tablecie. Pozostałe strony są w wysuwanym menu. */
@Component({
  selector: 'app-mobile-nav',
  imports: [RouterLink, RouterLinkActive, ProBadgeComponent],
  template: `
    <nav
      aria-label="Skróty"
      class="no-print border-line bg-page fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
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
              <svg viewBox="0 0 24 24" class="size-6" aria-hidden="true">
                <path [attr.d]="t.icon" />
              </svg>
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
            <svg viewBox="0 0 24 24" class="size-6" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            Menu
          </button>
        </li>
      </ul>
    </nav>

    <dialog
      #sheet
      class="sheet bg-page text-ink"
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
            <svg viewBox="0 0 24 24" class="nav-icon size-6" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <ul class="divide-line border-line mt-1 divide-y border-t">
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
        </ul>
      </div>
    </dialog>
  `,
})
export class MobileNavComponent {
  protected readonly plan = inject(PlanService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('sheet');

  protected readonly tabs = [
    { path: '/pulpit', label: 'Pulpit', icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z' },
    {
      path: '/trening',
      label: 'Trening',
      icon: 'M5 4h14v16H5zM8 9l1.500 1.500L12 8M14 9.500h2.500M8 15l1.500 1.500L12 14M14 15.500h2.500',
    },
    {
      path: '/powtorki',
      label: 'Powtórki',
      icon: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5M12 8v4.500l3 2',
    },
    {
      path: '/poradniki',
      label: 'Poradniki',
      icon: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13',
    },
  ];
  protected readonly more = [
    { path: '/konto', label: 'Konto', pro: false },
    { path: '/cennik', label: 'Cennik', pro: false },
    { path: '/rozmowa', label: 'Rozmowa z psychologiem', pro: true },
    { path: '/baza', label: 'Baza pytań', pro: false },
    { path: '/jednostki', label: 'Jednostki', pro: false },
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
