import { Component, afterNextRender, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../core/services/account.service';

import STATS from '../../../content/stats.json';

@Component({
  selector: 'app-pricing',
  imports: [RouterLink],
  template: `
    <div class="page max-w-5xl">
      <h1 class="text-4xl leading-none sm:text-6xl">Darmowy i PRO</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Zacznij za darmo. PRO przydaje się, gdy chcesz ćwiczyć na całej bazie.
      </p>
      <table class="mt-8 w-full table-fixed text-left">
        <thead>
          <tr class="align-top">
            <td class="w-[38%] sm:w-2/5"></td>
            <th scope="col" class="px-3 py-4 font-normal sm:px-5">
              <span class="block font-semibold">Darmowy</span>
              <span class="block text-2xl font-bold sm:text-4xl">0 zł</span>
              <span class="text-muted block text-sm">bez konta</span>
            </th>
            <th
              scope="col"
              class="bg-primary text-primary-ink rounded-t-lg px-3 py-4 font-normal sm:px-5"
            >
              <span class="block font-semibold">PRO</span>
              @if (account.status() === 'loading') {
                <span class="sr-only">Sprawdzam cenę…</span
                ><span class="sk mt-1 block h-9 max-w-28"></span>
              } @else if (account.price(); as price) {
                <span class="block text-2xl font-bold sm:text-4xl">{{ price }}</span>
                <span class="block text-sm">raz, bez limitu czasu</span>
              } @else {
                <span class="block text-sm">Sprzedaż jeszcze nie ruszyła.</span>
              }
            </th>
          </tr>
        </thead>
        <tbody>
          @for (r of rows; track r[0]) {
            <tr>
              <th scope="row" class="border-line border-t py-3 pr-3 font-normal">{{ r[0] }}</th>
              <td class="border-line text-muted border-t px-3 sm:px-5">{{ r[1] }}</td>
              <td class="border-line bg-accent-soft border-t px-3 font-semibold sm:px-5">
                {{ r[2] }}
              </td>
            </tr>
          }
        </tbody>
      </table>
      <div class="mt-8 flex flex-wrap gap-3 sm:justify-end">
        <a routerLink="/testy" class="btn px-6 max-sm:w-full">Zacznij za darmo</a>
        <a
          routerLink="/konto"
          [queryParams]="account.user() ? {} : { tryb: 'nowe' }"
          class="btn btn-primary px-6 max-sm:w-full"
          >{{ account.salesOpen() ? 'Kup PRO' : 'Załóż konto' }}</a
        >
      </div>
      @if (account.salesOpen()) {
        <p class="text-muted mt-4 text-sm sm:text-right">
          Płacisz raz, bez abonamentu. Masz 14 dni na odstąpienie od umowy.
        </p>
      }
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
    ['Wszystkie pytania', STATS.free, STATS.all],
    ['Test wiedzy', STATS.knowledgeFree, STATS.knowledge],
    ['Próbny test wiedzy, 40 pytań w 40 minut', '1 zestaw', 'nowe pytania'],
    ['Zadania graficzne', STATS.figuralFree, STATS.figural],
    ['Codzienna nauka z powtórkami', 'tak', 'tak'],
    ['Próbny test MultiSelect (24 zadania)', 'tak', 'tak'],
    ['Własny trening: kategorie i długość', 'nie', 'tak'],
    ['Symulacja na czas, 400 pytań', 'nie', 'tak'],
    ['Raport par kontrolnych', '2 pary', 'wszystkie'],
    ['Błędy z wyjaśnieniem po próbnym teście', '3', 'wszystkie'],
    ['Eksport i wydruk raportu', 'nie', 'tak'],
    ['Próbna rozmowa kwalifikacyjna', 'nie', 'tak'],
    ['Poradniki', 'wszystkie', 'wszystkie'],
  ];
}
