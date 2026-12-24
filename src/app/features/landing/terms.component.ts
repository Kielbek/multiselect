import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/config/site.config';

/** Projekt regulaminu. Przed sprzedażą powinien go sprawdzić prawnik. */
@Component({
  selector: 'app-terms',
  imports: [RouterLink],
  template: `
    <div class="page max-w-4xl">
      <article class="space-y-8 leading-relaxed">
        <h1 class="text-3xl">Regulamin</h1>
        @if (!site.operator) {
          <p class="bg-warn-soft text-warn rounded-md p-4">
            To projekt. Sprzedaż jest wyłączona, dopóki nie ma danych sprzedawcy.
          </p>
        }
        <section>
          <h2 class="text-lg">1. Kto prowadzi serwis</h2>
          <p class="mt-3">
            {{ site.operator ?? '[dane sprzedawcy]' }}, e-mail:
            {{ site.email ?? '[adres e-mail]' }}.
          </p>
        </section>
        <section>
          <h2 class="text-lg">2. Co oferujemy</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>Poradniki i darmowy trening działają bez konta.</li>
            <li>
              Plan PRO daje dostęp do pełnej bazy zadań i dodatkowych funkcji opisanych w
              <a routerLink="/cennik" class="text-accent underline">cenniku</a>.
            </li>
            <li>
              Zadania są autorskie. Nie są to pytania z testu MultiSelect-R i nie gwarantujemy
              wyniku rekrutacji.
            </li>
            <li>Potrzebujesz aktualnej przeglądarki, internetu i adresu e-mail do konta PRO.</li>
            <li>
              Wyniki zapisują się w przeglądarce, na jednym urządzeniu. Postęp nauki możesz też
              zapisywać na koncie.
            </li>
          </ul>
        </section>
        <section>
          <h2 class="text-lg">3. Zakup</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>
              Cenę brutto widzisz przed zamówieniem. Płatność jest jednorazowa i nie odnawia się
              sama.
            </li>
            <li>Płatność obsługuje Stripe. Umowę zawieramy, gdy płatność zostanie potwierdzona.</li>
            <li>
              Dostęp włącza się od razu po potwierdzeniu. PRO nie ma daty końca i działa tak długo,
              jak prowadzimy serwis. O zamknięciu serwisu uprzedzimy mailem.
            </li>
            <li>Konto jest dla jednej osoby. Nie wolno udostępniać ani odsprzedawać bazy zadań.</li>
          </ul>
        </section>
        <section>
          <h2 class="text-lg">4. Odstąpienie od umowy</h2>
          <p class="mt-3">
            Masz 14 dni od zakupu na odstąpienie bez podania przyczyny. Użyj przycisku „Odstąp od
            umowy tutaj” na stronie konta albo napisz na nasz adres e-mail. Zwracamy całą kwotę tą
            samą metodą płatności, najpóźniej w ciągu 14 dni. Dostęp PRO kończy się od razu.
          </p>
        </section>
        <section>
          <h2 class="text-lg">5. Reklamacje</h2>
          <p class="mt-3">
            Jeśli coś nie działa, napisz na nasz adres e-mail. Odpowiemy w ciągu 14 dni. Odpowiadamy
            za zgodność usługi z umową na zasadach z ustawy o prawach konsumenta. Możesz też zwrócić
            się do rzecznika konsumentów lub Inspekcji Handlowej.
          </p>
        </section>
        <section>
          <h2 class="text-lg">6. Konto i dane</h2>
          <p class="mt-3">
            Konto usuniesz w każdej chwili na stronie konta. Zasady przetwarzania danych opisuje
            strona <a routerLink="/prywatnosc" class="text-accent underline">Prywatność</a>.
          </p>
        </section>
        <section>
          <h2 class="text-lg">7. Zmiany</h2>
          <p class="mt-3">
            Do zakupu stosuje się regulamin z dnia zamówienia. Późniejsze zmiany nie pogarszają
            opłaconego dostępu.
          </p>
        </section>
      </article>
    </div>
  `,
})
export class TermsComponent {
  protected readonly site = SITE;
}
