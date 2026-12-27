import { Component } from '@angular/core';
import { SITE } from '../../core/config/site.config';

@Component({
  selector: 'app-privacy',
  template: `
    <div class="page max-w-4xl">
      <article class="space-y-8 leading-relaxed">
        <h1 class="text-3xl">Prywatność</h1>
        <section>
          <h2 class="text-lg">Co zostaje na Twoim urządzeniu</h2>
          <p class="mt-3">
            Odpowiedzi, wyniki, postęp nauki, daty i wyniki etapów rekrutacji, wybrana komenda,
            zaimportowane pytania i wybrany motyw zapisują się w pamięci tej przeglądarki. Aplikacja
            nie wysyła ich na serwer. Dwa wyjątki włączasz na stronie konta i są opisane niżej.
          </p>
        </section>
        <section>
          <h2 class="text-lg">Co zapisujemy, gdy masz konto</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>
              Adres e-mail, żeby Cię zalogować i wysłać potwierdzenia. Trzymamy go do usunięcia
              konta.
            </li>
            <li>
              Zakupy: kwotę, datę i status. Zostają po usunięciu konta, bez adresu e-mail, na
              potrzeby rozliczeń i reklamacji.
            </li>
            <li>
              Ustawienia przypomnień, jeśli je włączysz: dni, godzinę i datę testu. Znikają po
              wyłączeniu, przed testem albo po 90 dniach.
            </li>
            <li>
              Postęp nauki, jeśli włączysz jego zapis: poziom i termin powtórki każdego zadania, dni
              nauki, zakres nauki i datę testu. Bez odpowiedzi na pytania o Ciebie, raportów i
              etapów rekrutacji. Znika po wyłączeniu albo z kontem.
            </li>
            <li>
              Hasło w postaci skrótu. Nie da się z niego odczytać hasła, więc my też go nie znamy.
            </li>
            <li>
              Próby logowania i prośby o link: adres e-mail, skrót adresu IP i godzinę. Chronią
              przed nadużyciami. Kasujemy je po dobie, przy kolejnej prośbie o link.
            </li>
            <li>
              Niezbędny plik cookie, który pamięta logowanie do 60 dni. Przy logowaniu przez Google
              także drugi, na 10 minut.
            </li>
          </ul>
        </section>
        <section>
          <h2 class="text-lg">Komu powierzamy dane</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>Firma hostingowa, u której wynajmujemy serwer: strona, baza kont i jej kopie.</li>
            <li>
              Google: tylko gdy wybierzesz logowanie przez Google. Dostajemy z niego adres e-mail, a
              nie hasło ani kontakty.
            </li>
            <li>Stripe: płatność. Danych karty nie widzimy.</li>
            <li>Resend: wysyłka wiadomości e-mail.</li>
          </ul>
          <p class="mt-3">Nie ma reklam, analityki ani śledzenia. Danych nie sprzedajemy.</p>
        </section>
        <section>
          <h2 class="text-lg">Podstawa i Twoje prawa</h2>
          <p class="mt-3">
            Dane konta i zakupu są potrzebne do wykonania umowy i obowiązków podatkowych, a ochrona
            logowania to nasz uzasadniony interes. Przypomnienia wysyłamy za Twoją zgodą. Cofniesz
            ją linkiem w każdej wiadomości. Możesz poprosić o dostęp do danych, poprawienie,
            usunięcie, ograniczenie lub przeniesienie, zgłosić sprzeciw i złożyć skargę do Prezesa
            UODO.
          </p>
        </section>
        <section>
          <h2 class="text-lg">Jak usunąć dane</h2>
          <p class="mt-3">
            Konto usuniesz przyciskiem „Usuń konto”. Wyniki i postęp usuwa przycisk „Wyczyść” przy
            historii podejść, a daty etapów przycisk na stronie „Moja rekrutacja”. Wszystko z tego
            urządzenia usuniesz w ustawieniach przeglądarki.
          </p>
        </section>
        @if (site.operator) {
          <section>
            <h2 class="text-lg">Administrator</h2>
            <p class="mt-3">{{ site.operator }} {{ site.email }}</p>
          </section>
        }
      </article>
    </div>
  `,
})
export class PrivacyComponent {
  protected readonly site = SITE;
}
