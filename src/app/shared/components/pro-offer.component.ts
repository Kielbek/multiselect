import { Component, afterNextRender, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../core/services/account.service';
import { PlanService } from '../../core/services/plan.service';

/** Jedna oferta PRO w całym serwisie: nagłówek, treść strony i cena. Po zakupie zostaje sama treść. */
@Component({
  selector: 'app-pro-offer',
  imports: [RouterLink],
  host: { class: 'block' },
  template: `
    <section class="rounded-lg bg-[#102945] p-5 text-white sm:p-7" aria-labelledby="pro-offer">
      <h2 id="pro-offer" class="text-2xl">{{ plan.isPro() ? ownedHeading() : heading() }}</h2>
      @if (!plan.isPro() && text()) {
        <p class="mt-2 max-w-2xl text-blue-100">{{ text() }}</p>
      }
      <div class="mt-4"><ng-content /></div>
      @if (!plan.isPro()) {
        <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          @if (account.price(); as price) {
            <a
              routerLink="/konto"
              [queryParams]="account.user() ? {} : { tryb: 'nowe' }"
              class="btn min-h-12 border-white bg-white px-6 text-base text-[#102945] hover:bg-blue-50 max-sm:w-full"
              >Kup PRO za {{ price }}</a
            >
          }
          <a
            routerLink="/cennik"
            class="inline-flex min-h-11 items-center font-semibold underline max-sm:mx-auto"
            >Porównaj darmowy i PRO</a
          >
        </div>
        @if (account.price()) {
          <p class="mt-3 text-sm text-blue-100">
            Płacisz raz, bez abonamentu. Masz 14 dni na odstąpienie od umowy.
          </p>
        }
      }
    </section>
  `,
})
export class ProOfferComponent {
  protected readonly account = inject(AccountService);
  protected readonly plan = inject(PlanService);

  readonly heading = input.required<string>();
  readonly ownedHeading = input('Twoje testy PRO');
  readonly text = input('');

  constructor() {
    // Cena przychodzi z serwera, więc nie ma jej w gotowym HTML-u.
    afterNextRender(() => void this.account.ensure());
  }
}
