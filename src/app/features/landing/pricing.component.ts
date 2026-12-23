import { Component, afterNextRender, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../core/services/account.service';

import STATS from '../../../content/stats.json';

@Component({
  selector: 'app-pricing',
  imports: [RouterLink],
  template: `
    <div class="page max-w-4xl">
      <h1 class="text-3xl sm:text-4xl">Darmowy i PRO</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Zacznij za darmo. PRO przydaje się, gdy chcesz ćwiczyć na całej bazie.
      </p>
      <div class="relative mt-8 overflow-x-auto">
        <table class="w-full text-left">
          <thead>
            <tr class="border-ink border-b-2">
              <th scope="col" class="py-3 pr-4 font-semibold">Co dostajesz</th>
              <th scope="col" class="w-28 px-3 font-semibold">FREE</th>
              <th scope="col" class="w-32 px-3 font-semibold">PRO</th>
            </tr>
          </thead>
          <tbody>
            @for (r of rows; track r[0]) {
              <tr class="border-line border-b">
                <th scope="row" class="py-3 pr-4 font-normal">{{ r[0] }}</th>
                <td class="text-muted px-3">{{ r[1] }}</td>
                <td class="px-3 font-medium">{{ r[2] }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <div class="mt-8 flex flex-wrap items-center gap-4">
        <a routerLink="/pulpit" class="btn">Zacznij za darmo</a>
        <a routerLink="/konto" class="btn btn-primary">{{
          account.salesOpen() ? 'Kup PRO' : 'Załóż konto'
        }}</a>
        @if (account.status() === 'loading') {
          <p role="status">
            <span class="sr-only">Sprawdzam cenę…</span><span class="sk block h-5 w-32"></span>
          </p>
        } @else {
          <p class="text-muted">
            {{ account.priceLabel() ?? 'Sprzedaż PRO jeszcze nie ruszyła.' }}
          </p>
        }
      </div>
    </div>
  `,
})
export class PricingComponent {
  protected readonly account = inject(AccountService);
  constructor() {
    // Cena przychodzi z serwera, więc nie ma jej w gotowym HTML-u.
    afterNextRender(() => void this.account.ensure());
  }

  protected readonly rows = [
    ['Pytania', STATS.free, STATS.all],
    ['Zadania graficzne', STATS.figuralFree, STATS.figural],
    ['Codzienna nauka z powtórkami', 'tak', 'tak'],
    ['Test diagnostyczny', 'tak', 'tak'],
    ['Własny trening: kategorie i długość', 'nie', 'tak'],
    ['Symulacja na czas, 400 pytań', 'nie', 'tak'],
    ['Raport par kontrolnych', '2 pary', 'wszystkie'],
    ['Eksport i wydruk raportu', 'nie', 'tak'],
    ['Przygotowanie do rozmowy', 'nie', 'tak'],
    ['Poradniki', 'wszystkie', 'wszystkie'],
  ];
}
