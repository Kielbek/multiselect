import { Component } from '@angular/core';
import { SITE } from '../../core/config/site.config';

@Component({
  selector: 'app-privacy',
  template: `
    <article class="page max-w-3xl space-y-8 leading-relaxed">
      <h1 class="text-3xl">Prywatność</h1>
      <section>
        <h2 class="text-lg">Co zostaje na Twoim urządzeniu</h2>
        <p class="mt-3">
          Odpowiedzi, wyniki, postęp nauki, data testu, zaimportowane pytania i wybrany motyw
          zapisują się w pamięci tej przeglądarki. Aplikacja nie wysyła ich na serwer.
        </p>
      </section>
      <section>
        <h2 class="text-lg">Czego nie robimy</h2>
        <p class="mt-3">
          Nie ma kont, reklam, analityki ani plików cookie do śledzenia. Serwer, na którym stoi
          strona, może zapisywać standardowe logi, na przykład adres IP i godzinę wejścia.
        </p>
      </section>
      <section>
        <h2 class="text-lg">Jak usunąć dane</h2>
        <p class="mt-3">
          Przycisk „Wyczyść” przy historii podejść usuwa wyniki i postęp. Wszystko naraz usuniesz,
          czyszcząc dane tej strony w ustawieniach przeglądarki.
        </p>
      </section>
      @if (site.operator) {
        <section>
          <h2 class="text-lg">Administrator</h2>
          <p class="mt-3">{{ site.operator }} {{ site.email }}</p>
        </section>
      }
    </article>
  `,
})
export class PrivacyComponent {
  protected readonly site = SITE;
}
