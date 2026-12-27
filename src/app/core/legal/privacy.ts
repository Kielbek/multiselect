import { SITE } from '../config/site.config';
import { LegalDoc } from './legal';

const email = SITE.email ?? '[adres e-mail]';

export const PRIVACY: LegalDoc = {
  title: 'Polityka prywatności',
  lead: 'W skrócie: uczysz się bez konta, a wyniki zostają na Twoim urządzeniu. Nie ma reklam, statystyk odwiedzin ani śledzenia. Na serwer trafia tylko to, co jest potrzebne do konta, zakupu i funkcji włączonych przez Ciebie.',
  sections: [
    {
      id: 'administrator',
      title: 'Kto odpowiada za dane',
      blocks: [
        {
          rows: [
            ['Administrator danych', SITE.operator ?? '[nazwa i adres sprzedawcy]'],
            ['Kontakt w sprawie danych', email],
          ],
        },
        'Nie mamy inspektora ochrony danych, bo przepisy nas do tego nie zobowiązują. Na pytania odpowiadamy sami.',
      ],
    },
    {
      id: 'urzadzenie',
      title: 'Co zostaje tylko u Ciebie',
      blocks: [
        'Te dane zapisują się w pamięci przeglądarki i nie są wysyłane na serwer:',
        [
          'odpowiedzi, wyniki, raporty i błędy, także odpowiedzi na pytania o Ciebie,',
          'daty, wyniki i dokumenty zaznaczone w „Mojej rekrutacji” oraz notatki do rozmowy,',
          'wybrana komenda, wynik quizu i kalkulatora,',
          'własne pytania wczytane do aplikacji oraz ustawienia, na przykład ciemny motyw.',
        ],
        'Nie widzimy ich i nie możemy ich odzyskać. Znikną, gdy wyczyścisz dane przeglądarki.',
      ],
    },
    {
      id: 'cele',
      title: 'Co trafia na serwer, po co i na jak długo',
      blocks: [
        'Przy każdym celu podajemy podstawę z RODO, czyli unijnego rozporządzenia o ochronie danych.',
        {
          rows: [
            [
              'Konto i logowanie',
              'Adres e-mail, data założenia konta i skrót hasła, z którego nie da się odczytać hasła. Podstawa: umowa (art. 6 ust. 1 lit. b). Do usunięcia konta.',
            ],
            [
              'Zakup, zwrot i reklamacja',
              'Numer zamówienia i płatności, kwota, daty i status. Podstawa: umowa (lit. b), a w sprawach podatkowych i konsumenckich obowiązek prawny (lit. c). Przez czas posiadania konta, a po jego usunięciu bez adresu e-mail, przez 6 lat od końca roku zakupu.',
            ],
            [
              'Zapis postępu na koncie, jeśli go włączysz',
              'Poziom i termin powtórki każdego zadania, dni i zakres nauki, data testu. Podstawa: umowa (lit. b). Do wyłączenia zapisu lub usunięcia konta.',
            ],
            [
              'Przypomnienia mailem, jeśli je włączysz',
              'Dni, godzina i data testu. Podstawa: Twoja zgoda (lit. a). Do wyłączenia, a najdłużej do dnia przed testem lub przez 90 dni.',
            ],
            [
              'Ochrona logowania',
              'Adres e-mail, godzina próby i skrót adresu IP. Podstawa: nasz uzasadniony interes, czyli blokowanie włamań i nadużyć (lit. f). Około doby.',
            ],
            [
              'Korespondencja i roszczenia',
              'To, co do nas napiszesz, i Twój adres. Podstawa: odpowiedź na Twoją sprawę oraz obrona lub dochodzenie roszczeń, czyli uzasadniony interes (lit. f), a przy reklamacji obowiązek prawny (lit. c). Do zamknięcia sprawy, a gdy dotyczy umowy, do przedawnienia roszczeń.',
            ],
            [
              'Kopie bezpieczeństwa',
              'Te same dane w kopii bazy, na wypadek awarii. Podstawa: uzasadniony interes (lit. f). Kopię na serwerze co godzinę zastępuje nowa, więc usunięte dane znikają także z niej.',
            ],
          ],
        },
        'Podanie danych jest dobrowolne. Bez adresu e-mail nie założymy jednak konta ani nie sprzedamy planu PRO.',
        'Adres IP jest technicznie potrzebny, żeby wysłać Ci stronę. Aplikacja nie zapisuje historii odwiedzin.',
      ],
    },
    {
      id: 'cookies',
      title: 'Pliki cookie i pamięć przeglądarki',
      blocks: [
        'Używamy tylko tego, co jest konieczne do działania funkcji, z których korzystasz. Przepisy nie wymagają na to zgody, dlatego nie ma okienka z cookies.',
        {
          rows: [
            ['__Host-session', 'Plik cookie. Pamięta logowanie, do 60 dni lub do wylogowania.'],
            [
              '__Host-google',
              'Plik cookie. Zabezpiecza logowanie przez Google, do 10 minut. Powstaje tylko przy tym logowaniu.',
            ],
            [
              'Pamięć przeglądarki (nazwy od „mst.”)',
              'Wyniki, postęp, ustawienia i inne dane z punktu 2. Dopóki ich nie usuniesz.',
            ],
            [
              'Pamięć offline (nazwy od „kursdopolicji-”)',
              'Pliki aplikacji, żeby nauka działała bez internetu. Zadania PRO znikają stąd po wylogowaniu.',
            ],
          ],
        },
        'Wszystko możesz usunąć lub zablokować w ustawieniach przeglądarki. Bez cookies nie zadziała logowanie.',
      ],
    },
    {
      id: 'odbiorcy',
      title: 'Kto jeszcze ma dostęp do danych',
      blocks: [
        'Danych nie sprzedajemy ani nie udostępniamy do reklam. Korzystamy z tych firm:',
        {
          rows: [
            ['Firma hostingowa', 'Utrzymuje serwer, na którym działa strona i baza kont.'],
            ['Resend (USA)', 'Wysyła nasze maile. Dostaje adres e-mail i treść wiadomości.'],
            [
              'Stripe',
              'Obsługuje płatności i zwroty. Dostaje adres e-mail, kwotę i dane płatności, które podajesz bezpośrednio jemu. Za część z nich odpowiada samodzielnie, według własnej polityki.',
            ],
            [
              'Google',
              'Tylko gdy wybierzesz logowanie przez Google. Google dowiaduje się, że logujesz się w tym serwisie. My dostajemy wyłącznie adres e-mail i informację, że jest potwierdzony. Używamy ich tylko do logowania.',
            ],
          ],
        },
        'Dane może też dostać biuro rachunkowe lub prawnik, jeśli będą potrzebni, oraz organ państwa, gdy wymaga tego prawo.',
      ],
    },
    {
      id: 'poza-ue',
      title: 'Dane poza Unią Europejską',
      blocks: [
        'Resend, Stripe i Google mogą przetwarzać dane w USA. Podstawą jest decyzja Komisji Europejskiej o ramach ochrony danych UE–USA (Data Privacy Framework) dla firm z certyfikatem albo standardowe klauzule umowne zatwierdzone przez Komisję.',
        `Napisz na ${email}, jeśli chcesz dostać kopię tych zabezpieczeń.`,
      ],
    },
    {
      id: 'prawa',
      title: 'Twoje prawa',
      blocks: [
        'Masz prawo do:',
        [
          'dostępu do danych i otrzymania ich kopii,',
          'poprawienia, usunięcia lub ograniczenia ich przetwarzania,',
          'przeniesienia danych, które przetwarzamy na podstawie umowy lub zgody,',
          'sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie,',
          'cofnięcia zgody w każdej chwili. Nie wpływa to na to, co wydarzyło się wcześniej.',
        ],
        `Napisz na ${email} z adresu przypisanego do konta. Odpowiemy bez zbędnej zwłoki, najpóźniej w ciągu miesiąca. W trudnej sprawie możemy przedłużyć ten czas o 2 miesiące i wtedy Cię o tym uprzedzimy.`,
        'Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych, ul. Moniuszki 1A, 00-014 Warszawa, uodo.gov.pl.',
      ],
    },
    {
      id: 'usuwanie',
      title: 'Jak samodzielnie usunąć dane',
      blocks: [
        {
          rows: [
            ['Konto', 'Przycisk „Usuń konto” na stronie [konta](/konto). Działa od razu.'],
            ['Postęp zapisany na koncie', 'Przycisk „Wyłącz i usuń z konta” na tej samej stronie.'],
            ['Przypomnienia', 'Link na końcu każdej wiadomości albo przycisk na stronie konta.'],
            [
              'Wyniki na tym urządzeniu',
              'Przycisk „Wyczyść” przy historii podejść albo ustawienia przeglądarki.',
            ],
          ],
        },
        'Usunięcie konta nie czyści pamięci przeglądarki na Twoich urządzeniach.',
      ],
    },
    {
      id: 'automatyzacja',
      title: 'Automatyczne decyzje',
      blocks: [
        'Aplikacja sama dobiera zadania do powtórki na podstawie Twoich odpowiedzi. Robi to na Twoim urządzeniu i służy to tylko nauce. Nie podejmujemy automatycznie decyzji, które mają dla Ciebie skutki prawne, i nie oceniamy Cię dla żadnej służby.',
      ],
    },
    {
      id: 'bezpieczenstwo',
      title: 'Jak chronimy dane',
      blocks: [
        'Połączenie jest szyfrowane. Hasła, linki do logowania i sesje zapisujemy tylko jako skróty. Liczba prób logowania jest ograniczona, a dostęp do serwera ma tylko administrator i upoważnione osoby.',
      ],
    },
    {
      id: 'zmiany',
      title: 'Zmiany tej polityki',
      blocks: [
        'Zmienimy ją, gdy zmieni się serwis, dostawcy lub przepisy. O ważnej zmianie napiszemy mailem do osób z kontem. Datę aktualnej wersji widzisz na górze strony.',
      ],
    },
  ],
};
