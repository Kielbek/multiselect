import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/config/site.config';
import { GUIDES, UNITS } from '../content/content';

@Component({
  selector: 'app-about',
  imports: [RouterLink],
  template: `
    <div class="page max-w-4xl">
      <article class="space-y-8 leading-relaxed">
        <header>
          <h1 class="text-3xl">O nas: jak powstają poradniki</h1>
          <p class="mt-4 text-lg">
            KursDoPolicji.pl pomaga przygotować się do rekrutacji do Policji. To niezależny serwis.
            Nie prowadzi go Policja ani wydawca testu MultiSelect.
          </p>
        </header>

        <section>
          <h2 class="text-lg">Kto odpowiada za treść</h2>
          <p class="mt-3">
            Teksty przygotowuje redakcja serwisu.
            @if (site.operator) {
              Wydawca: {{ site.operator }}.
            }
            Nie podpisujemy ich nazwiskiem policjanta ani psychologa, bo żaden ich nie zatwierdzał.
            Dlatego przy każdym fakcie podajemy źródło, w którym możesz go sprawdzić.
          </p>
          <p class="mt-3">
            Przy zbieraniu materiałów i pisaniu używamy narzędzi sztucznej inteligencji. Nie są one
            dla nas źródłem. Informacja bez pokrycia w przepisie albo materiale Policji nie trafia
            do poradnika.
          </p>
        </section>

        <section>
          <h2 class="text-lg">Skąd bierzemy informacje</h2>
          <ol class="mt-3 list-decimal space-y-2 pl-6">
            <li>
              <strong>Przepisy.</strong> Ustawa o Policji, rozporządzenie o naborze z 14 lutego 2025
              roku, kodeksy i zarządzenia Komendanta Głównego.
            </li>
            <li>
              <strong>Strony Policji.</strong> Serwis praca.policja.pl, strony komend wojewódzkich i
              ich biuletyny informacji publicznej.
            </li>
            <li>
              <strong>Listy rankingowe.</strong> Komendy publikują punkty kandydatów bez nazwisk.
              Sami liczymy z nich środkowe i najniższe wyniki.
            </li>
          </ol>
          <p class="mt-3">
            Fora i grupy w mediach społecznościowych nie są źródłem. Gdy dwa materiały Policji mówią
            co innego, piszemy o tym wprost.
          </p>
        </section>

        <section>
          <h2 class="text-lg">Jak sprawdzamy teksty</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>Numer w nawiasie przy zdaniu prowadzi do źródła na końcu strony.</li>
            <li>
              Data „aktualizacja” to dzień ostatniej większej zmiany w tekście. Nie zmieniamy jej
              bez powodu.
            </li>
            <li>
              Najczęściej wracamy do terminów przyjęć, zarobków i adresów komend, bo zmieniają się
              co roku lub częściej.
            </li>
            <li>
              Nasze rady, na przykład plan nauki, oddzielamy od zasad naboru. Nie udajemy, że to
              wymagania Policji.
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg">Czego nie robimy</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>Nie sprzedajemy „prawdziwych pytań” z testu MultiSelect. Nie są publiczne.</li>
            <li>Nie obiecujemy, że zdasz. O wyniku decyduje Policja.</li>
            <li>
              Nie wymyślamy opinii o serwisie. Osoby w przykładach to nie prawdziwi kandydaci.
            </li>
            <li>Nie uczymy, jak oszukać test osobowości lub wariograf.</li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg">Z czego się utrzymujemy</h2>
          <p class="mt-3">
            Z dostępu PRO do trenera. {{ count }} poradników i opisów jednostek czytasz za darmo,
            bez konta i bez reklam. Nikt nie płaci nam za polecanie komendy, szkoły ani kursu. Co
            jest w PRO, opisuje <a routerLink="/cennik" class="text-accent underline">cennik</a>.
          </p>
        </section>

        <section>
          <h2 class="text-lg">Widzisz błąd?</h2>
          <p class="mt-3">
            @if (site.email) {
              Napisz na
              <a [href]="'mailto:' + site.email" class="text-accent underline">{{ site.email }}</a>.
              Podaj adres strony i źródło, jeśli je masz. Poprawiony tekst dostaje nową datę
              sprawdzenia.
            } @else {
              Najpierw porównaj tekst ze źródłem podanym na dole strony. Wiążące jest zawsze
              ogłoszenie Twojej komendy, a nie nasz poradnik.
            }
          </p>
          <p class="mt-3">
            Skąd pochodzą zadania w trenerze i jak liczymy wyniki, przeczytasz w
            <a routerLink="/metodologia" class="text-accent underline">metodologii</a>.
          </p>
        </section>
      </article>
    </div>
  `,
})
export class AboutComponent {
  protected readonly site = SITE;
  protected readonly count = GUIDES.length + UNITS.length;
}
