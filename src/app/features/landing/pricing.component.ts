import { Component, afterNextRender, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon.component';
import { AccountService } from '../../core/services/account.service';

import STATS from '../../../content/stats.json';

@Component({
  selector: 'app-pricing',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page max-w-5xl">
      <h1 class="text-3xl sm:text-4xl">Darmowy i PRO</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Zacznij za darmo. PRO przydaje się, gdy chcesz ćwiczyć na całej bazie.
      </p>
      <div class="mt-8 grid gap-5 md:grid-cols-2">
        <section class="panel flex flex-col" aria-labelledby="free">
          <h2 id="free" class="text-lg">Darmowy</h2>
          <p class="mt-2 text-3xl font-semibold tracking-tight">0 zł</p>
          <p class="text-muted mt-1 text-sm">Bez konta i bez limitu czasu.</p>
          <ul class="mt-5 mb-6 space-y-2.5">
            @for (item of free; track item) {
              <li class="flex gap-2.5">
                <app-icon class="text-accent mt-0.5" name="check" />{{ item }}
              </li>
            }
          </ul>
          <a routerLink="/pulpit" class="btn mt-auto">Zacznij za darmo</a>
        </section>
        <section class="block-navy flex flex-col" aria-labelledby="pro">
          <h2 id="pro" class="text-lg">PRO</h2>
          @if (account.status() === 'loading') {
            <p role="status" class="mt-2">
              <span class="sr-only">Sprawdzam cenę…</span><span class="sk block h-9 w-44"></span>
            </p>
          } @else if (account.priceLabel(); as price) {
            <p class="mt-2 text-3xl font-semibold tracking-tight">{{ price }}</p>
          } @else {
            <p class="mt-2 text-xl font-semibold tracking-tight">
              Sprzedaż PRO jeszcze nie ruszyła.
            </p>
          }
          <p class="text-muted mt-1 text-sm">Płacisz raz. Nic nie odnawia się samo.</p>
          <ul class="mt-5 mb-6 space-y-2.5">
            @for (item of pro; track item) {
              <li class="flex gap-2.5">
                <app-icon class="text-accent mt-0.5" name="check" />{{ item }}
              </li>
            }
          </ul>
          <a routerLink="/konto" class="btn btn-primary mt-auto">{{
            account.salesOpen() ? 'Kup PRO' : 'Załóż konto'
          }}</a>
        </section>
      </div>
      <section class="panel mt-5" aria-labelledby="compare">
        <h2 id="compare" class="text-lg">Porównanie</h2>
        <table class="mt-2 w-full text-left max-sm:text-sm">
          <thead class="text-muted text-sm">
            <tr class="border-line border-b">
              <th scope="col" class="py-3 pr-4 font-medium">Co dostajesz</th>
              <th scope="col" class="w-24 px-2 font-medium sm:w-32">Darmowy</th>
              <th scope="col" class="w-20 px-2 font-medium sm:w-32">PRO</th>
            </tr>
          </thead>
          <tbody class="divide-line divide-y">
            @for (r of rows; track r[0]) {
              <tr>
                <th scope="row" class="py-3 pr-4 font-normal">{{ r[0] }}</th>
                <td class="text-muted px-2">{{ r[1] }}</td>
                <td class="px-2 font-medium">{{ r[2] }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    </div>
  `,
})
export class PricingComponent {
  protected readonly account = inject(AccountService);
  constructor() {
    // Cena przychodzi z serwera, więc nie ma jej w gotowym HTML-u.
    afterNextRender(() => void this.account.ensure());
  }

  protected readonly free = [
    `${STATS.free} pytań, w tym ${STATS.figuralFree} graficznych`,
    'Codzienna nauka z powtórkami',
    'Test diagnostyczny na czas',
  ];
  protected readonly pro = [
    `Cała baza: ${STATS.all} pytań, w tym ${STATS.figural} graficznych`,
    'Symulacja na czas, 400 pytań',
    'Pełny raport i powtórki błędów',
    'Przygotowanie do rozmowy z psychologiem',
  ];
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
