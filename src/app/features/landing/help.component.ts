import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/config/site.config';

interface Help {
  q: string;
  a: string[];
  link?: { path: string; label: string };
}

@Component({
  selector: 'app-help',
  imports: [RouterLink],
  template: `
    <div class="page max-w-4xl">
      <h1 class="text-3xl">Pomoc</h1>
      @for (g of groups; track g.name) {
        <section class="mt-10" [attr.aria-labelledby]="g.id">
          <h2 [id]="g.id" class="scroll-mt-20 text-2xl">{{ g.name }}</h2>
          <div class="border-line mt-4 border-t">
            @for (i of g.items; track i.q) {
              <details class="border-line border-b">
                <summary class="hover:text-accent cursor-pointer py-4 font-semibold">
                  {{ i.q }}
                </summary>
                <div class="max-w-2xl space-y-3 pb-5 leading-relaxed">
                  @for (p of i.a; track p) {
                    <p>{{ p }}</p>
                  }
                  @if (i.link; as l) {
                    <p>
                      <a [routerLink]="l.path" class="text-accent underline">{{ l.label }}</a>
                    </p>
                  }
                </div>
              </details>
            }
          </div>
        </section>
      }
      <section class="block-lead mt-10" aria-labelledby="kontakt">
        <h2 id="kontakt" class="text-lg">Nie ma tu odpowiedzi?</h2>
        @if (site.email; as email) {
          <p class="mt-2">
            Napisz na <a [href]="'mailto:' + email" class="underline">{{ email }}</a>. Przy sprawach
            z zakupem podaj adres e-mail z konta.
          </p>
        } @else {
          <p class="mt-2">Adres e-mail do kontaktu pojawi się tu przed startem sprzedaży.</p>
        }
      </section>
    </div>
  `,
})
export class HelpComponent {
  protected readonly site = SITE;
  protected readonly groups: { id: string; name: string; items: Help[] }[] = [
    {
      id: 'logowanie',
      name: 'Logowanie',
      items: [
        {
          q: 'Nie pamiętam hasła',
          a: [
            'Na stronie konta wybierz „Nie pamiętam hasła” i podaj e-mail. Wyślemy link, po którym ustawisz nowe. Zakup i postęp zostają.',
          ],
          link: { path: '/konto', label: 'Przejdź do konta' },
        },
        {
          q: 'Nie przyszedł link do ustawienia hasła',
          a: [
            'Poczekaj kilka minut i zajrzyj do folderu ze spamem. Sprawdź, czy w adresie nie ma literówki.',
            'Możesz poprosić o 3 linki w ciągu 15 minut. Potem trzeba chwilę odczekać.',
          ],
        },
        {
          q: 'Link nie działa',
          a: ['Link działa 15 minut i tylko raz. Poproś o nowy i użyj najnowszej wiadomości.'],
        },
        {
          q: 'Za dużo prób logowania',
          a: ['Odczekaj 15 minut albo ustaw nowe hasło. Blokada zniknie od razu po zmianie.'],
        },
        {
          q: 'Mam ikonę na iPhonie, a link otwiera się w Safari',
          a: ['Ustaw hasło w Safari. Potem otwórz stronę z ikony i zaloguj się tym hasłem.'],
        },
        {
          q: 'Czy potrzebuję konta?',
          a: [
            'Nie do darmowej nauki. Konto jest potrzebne do planu PRO, przypomnień mailem i nauki na kilku urządzeniach.',
          ],
        },
      ],
    },
    {
      id: 'platnosc',
      name: 'Płatność i PRO',
      items: [
        {
          q: 'Płatność przeszła, a PRO się nie włączyło',
          a: [
            'Otwórz stronę konta i odśwież ją. Dostęp włącza się, gdy bank potwierdzi płatność. Zwykle trwa to kilka sekund, a przy przelewie może potrwać dłużej.',
            'Sprawdź też, czy logujesz się tym samym adresem e-mail co przy zakupie.',
          ],
        },
        {
          q: 'Czy PRO odnawia się samo?',
          a: ['Nie. Płacisz raz i nie ma kolejnych opłat ani daty końca.'],
          link: { path: '/cennik', label: 'Co jest w PRO' },
        },
        {
          q: 'Jak dostać zwrot?',
          a: [
            'Masz 14 dni od zakupu, bez podawania przyczyny. Na stronie konta, w części „Zakupy”, użyj „Odstąp od umowy tutaj”. Dostęp skończy się od razu, a pieniądze wrócą tą samą drogą.',
          ],
          link: { path: '/regulamin', label: 'Zasady w regulaminie' },
        },
      ],
    },
    {
      id: 'nauka',
      name: 'Nauka',
      items: [
        {
          q: 'Czy to są prawdziwe pytania z testu?',
          a: [
            'Nie. Zadania są nasze i ćwiczą podobne umiejętności. Pytania z testu psychologicznego nie są publiczne, a my nie udajemy, że je mamy.',
          ],
          link: { path: '/metodologia', label: 'Skąd pochodzą zadania' },
        },
        {
          q: 'Znikły mi wyniki',
          a: [
            'Wyniki są w przeglądarce, w której się uczysz. Znikają po wyczyszczeniu jej danych i nie widać ich w innej przeglądarce ani w trybie prywatnym.',
            'Żeby nie stracić powtórek, zaloguj się i włącz na stronie konta zapis postępu.',
          ],
          link: { path: '/konto', label: 'Otwórz konto' },
        },
        {
          q: 'Jak uczyć się bez internetu?',
          a: [
            'Otwórz trening raz z internetem. Potem działa też bez sieci. Najwygodniej dodać go do ekranu głównego telefonu.',
          ],
        },
        {
          q: 'W pytaniu jest błąd',
          a: ['Napisz do nas i wklej treść pytania. Sprawdzimy je z przepisem i poprawimy.'],
        },
      ],
    },
  ];
}
