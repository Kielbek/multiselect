import { Component } from '@angular/core';

@Component({
  selector: 'app-methodology',
  template: `
    <div class="page max-w-4xl">
      <article class="space-y-8 leading-relaxed">
        <header>
          <h1 class="text-2xl">Metodologia i źródła</h1>
          <p class="bg-accent-soft mt-4 rounded-lg p-4">
            <strong>To nie jest baza pytań MultiSelect-R.</strong> Aplikacja nie zawiera pytań z
            tego testu, nie odtwarza ich i nie jest powiązana z Policją ani z wydawcą. Treść i klucz
            oceny prawdziwego badania nie są jawne.
          </p>
        </header>

        <section>
          <h2 class="text-lg">Co podają materiały Policji</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>
              Badanie składa się z części komputerowej i rozmowy z psychologiem, a jego częścią jest
              też obserwacja.
            </li>
            <li>
              Ocenia między innymi predyspozycje intelektualne, stabilność, zachowania społeczne i
              postawę w pracy.
            </li>
            <li>
              Materiał KWP w Poznaniu mówi o około 400 pytaniach, z których część ma limit czasu, i
              zaleca ćwiczenie synonimów i antonimów. To orientacja: inne publikacje podają inne
              liczby, a przepisy jej nie określają.
            </li>
          </ul>
          <p class="text-muted mt-3 text-sm">
            Zasady naboru się zmieniają. Przed badaniem sprawdź aktualny informator jednostki, do
            której składasz dokumenty.
          </p>
        </section>

        <section>
          <h2 class="text-lg">Co jest autorskie</h2>
          <p class="mt-3">
            Wszystkie pytania podstawowe napisano na potrzeby tej aplikacji. Mają tagi cech, a część
            tworzy pary kontrolne. Podział na kategorie, progi i wskaźniki to założenia treningowe,
            nie normy psychologiczne. Nie były badane na grupie kandydatów.
          </p>
          <p class="mt-3">
            Zadania graficzne i logiczne mają typowe formaty testów zdolności: matryce, ciągi,
            analogie i obroty figur. Układa je generator, który zna regułę. KWP w Poznaniu podaje,
            że używa też testu matryc Ravena. Nasze zadania nie pochodzą z niego ani z żadnego
            innego testu Policji.
          </p>
        </section>

        <section>
          <h2 class="text-lg">Pytania do testu wiedzy</h2>
          <p class="mt-3">
            Ułożyliśmy je sami na podstawie obowiązujących przepisów. Przy każdej odpowiedzi jest
            artykuł, w którym możesz ją sprawdzić. Stan prawny: grudzień 2026 r.
          </p>
          <p class="mt-3">
            To nie są pytania z oficjalnej bazy. Tę publikują komendy, bez odpowiedzi, i warto ją
            przejrzeć przed testem. Korzystamy z ustawy o Policji, ustawy o środkach przymusu
            bezpośredniego i broni palnej, Kodeksu postępowania karnego, Kodeksu postępowania w
            sprawach o wykroczenia, Konstytucji RP i rozporządzenia o uprawnieniach policjantów z 8
            listopada 2023 r.
          </p>
        </section>

        <section>
          <h2 class="text-lg">Jak liczymy spójność</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>
              Każda odpowiedź dostaje wartość zgody od 0 do 1. „Tak” to 1, „nie” to 0, a pięć stopni
              skali to 0, 0,25, 0,5, 0,75 i 1.
            </li>
            <li>
              Zdania o tym samym powinny mieć podobne wartości, a zdania przeciwne powinny się
              dopełniać do 1.
            </li>
            <li>Różnica do 0,25 to para spójna, do 0,5 napięcie, a powyżej 0,5 sprzeczność.</li>
            <li>Zgodność par w raporcie to średnia ze wszystkich kompletnych par w sesji.</li>
            <li>
              Pytania z jednej pary są rozrzucone po teście, zwykle o co najmniej 10 pozycji, a w
              krótkich sesjach o około jedną trzecią długości.
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg">Czego ten trening nie robi</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li>
              Nie mówi, jak odpowiadać na pytania o cechy, żeby wypaść lepiej. Najprostszą drogą do
              spójności jest szczerość.
            </li>
            <li>Nie przewiduje wyniku badania i nie zastępuje opinii psychologa.</li>
            <li>
              Nie wysyła Twoich odpowiedzi. Zostają w pamięci tej przeglądarki. Na koncie możesz
              zapisać tylko postęp nauki.
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg">Źródła</h2>
          <ul class="mt-3 space-y-3">
            @for (s of sources; track s.url) {
              <li>
                <a
                  [href]="s.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-accent underline"
                  >{{ s.name }}</a
                >
                <span class="text-muted block text-sm">{{ s.note }}</span>
              </li>
            }
          </ul>
        </section>
      </article>
    </div>
  `,
})
export class MethodologyComponent {
  protected readonly sources = [
    {
      name: 'KWP we Wrocławiu: Pytania do testu wiedzy, bez odpowiedzi',
      url: 'https://dolnoslaska.policja.gov.pl/download/411/254973/PYTANIADOTESTUWIEDZY-NIEZAWIERAJACEODPOWIEDZI.pdf',
      note: 'Oficjalna lista pytań.',
    },
    {
      name: 'Internetowy System Aktów Prawnych',
      url: 'https://isap.sejm.gov.pl/',
      note: 'Aktualne teksty ustaw i rozporządzeń.',
    },
    {
      name: 'praca.policja.pl',
      url: 'https://praca.policja.pl/',
      note: 'Oficjalny serwis naboru do służby.',
    },
    {
      name: 'KWP w Poznaniu: Test psychologiczny, wskazówki',
      url: 'https://wielkopolska.policja.gov.pl/download/308/357526/Wskazowkidotestupsychologicznego1.pdf',
      note: 'Orientacyjna liczba pytań, limit czasu, ćwiczenie synonimów i antonimów.',
    },
    {
      name: 'BIP KWP w Opolu: Etapy postępowania kwalifikacyjnego',
      url: 'https://opolska.bip.policja.gov.pl/KWO/rekrutacja-do-sluzby-w/8735,Etapy-postepowania-kwalifikacyjnego.pdf',
      note: 'Zakres badania: zdolności intelektualne, zachowania społeczne, stabilność, postawa w pracy.',
    },
    {
      name: 'BIP KWP w Bydgoszczy: Informacje dla kandydatów',
      url: 'https://kujawsko-pomorska.bip.policja.gov.pl/KWB/rekrutacja-do-sluzby-w/46330,INFORMACJE-DLA-KANDYDATOW-DO-SLUZBY-W-POLICJI-KTORZY-ROZPOCZELI-PROCEDURE-POSTEP.pdf',
      note: 'Kto prowadzi badanie i co jest jego celem.',
    },
  ];
}
