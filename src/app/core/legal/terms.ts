import { SITE } from '../config/site.config';
import { PRO_BENEFITS } from '../../shared/ui/format';
import { LegalDoc } from './legal';

const seller = SITE.operator ?? '[imię, nazwisko i adres sprzedawcy]';
const email = SITE.email ?? '[adres e-mail]';
/** Bez numeru wiersz się nie pokazuje. */
const phone: [string, string][] = SITE.phone ? [['Telefon', SITE.phone]] : [];

export const TERMS: LegalDoc = {
  title: 'Regulamin',
  lead: `Ten regulamin opisuje, jak działa ${SITE.name}, jak kupić plan PRO i jakie masz prawa. Żaden jego punkt nie odbiera praw, które daje Ci ustawa.`,
  sections: [
    {
      id: 'kto',
      title: 'Kto prowadzi serwis',
      blocks: [
        {
          rows: [['Sprzedawca i usługodawca', seller], ['E-mail', email], ...phone],
        },
        'Pod tymi danymi załatwisz każdą sprawę, także reklamację i odstąpienie od umowy.',
        `${SITE.name} to prywatny serwis. Nie jest prowadzony przez Policję, MSWiA ani autorów testu MultiSelect i nie jest z nimi powiązany.`,
      ],
    },
    {
      id: 'pojecia',
      title: 'Co oznaczają użyte słowa',
      blocks: [
        {
          rows: [
            ['Serwis', `strona i aplikacja ${SITE.name}.`],
            ['My', 'sprzedawca wskazany w punkcie 1.'],
            ['Konto', 'miejsce przypisane do Twojego adresu e-mail, chronione logowaniem.'],
            [
              'Plan PRO',
              'płatny dostęp do pełnej bazy zadań i funkcji wymienionych w [cenniku](/cennik).',
            ],
            [
              'Konsument',
              'osoba, która kupuje prywatnie. Te same prawa z punktów 7, 8 i 10 ma osoba prowadząca jednoosobową firmę, jeśli zakup nie ma dla niej charakteru zawodowego.',
            ],
          ],
        },
      ],
    },
    {
      id: 'uslugi',
      title: 'Co oferujemy',
      blocks: [
        [
          'Poradniki, kalkulatory i darmowy trening. Działają bez konta i bez opłat.',
          'Darmowe konto. Pozwala zapisać postęp nauki, uczyć się na kilku urządzeniach i włączyć przypomnienia mailem.',
          'Plan PRO, czyli wszystko z darmowej wersji i dodatkowo:',
        ],
        PRO_BENEFITS,
        'Dokładne porównanie jest w [cenniku](/cennik).',
        'Zadania piszemy sami. To nie są pytania z prawdziwego testu MultiSelect-R. Wyjątkiem są pytania z jawnych, urzędowych materiałów, które wyraźnie oznaczamy.',
        'Serwis pomaga się przygotować. Nie zastępuje badania ani porady psychologa, lekarza czy prawnika i nie gwarantuje wyniku rekrutacji. O przyjęciu do służby decyduje wyłącznie Policja lub inna służba.',
        'Zasady naboru się zmieniają. Przy poradnikach podajemy źródła i datę aktualizacji. Przed złożeniem dokumentów sprawdź aktualne ogłoszenie jednostki.',
      ],
    },
    {
      id: 'technika',
      title: 'Czego potrzebujesz',
      blocks: [
        [
          'Urządzenia z internetem i aktualną wersją przeglądarki, na przykład Chrome, Safari, Firefox lub Edge.',
          'Włączonej obsługi JavaScript, a do logowania także plików cookie.',
          'Własnego adresu e-mail, jeśli zakładasz konto.',
        ],
        'Po pierwszym otwarciu część nauki działa też bez internetu. Zadania PRO zapisują się wtedy w pamięci przeglądarki i znikają po wylogowaniu.',
        'Jak w każdej usłudze w internecie, istnieje ryzyko wyłudzenia hasła lub złośliwego oprogramowania. Używaj osobnego hasła i aktualizuj przeglądarkę. Nigdy nie prosimy o hasło w wiadomości.',
      ],
    },
    {
      id: 'konto',
      title: 'Konto',
      blocks: [
        [
          'Konto zakładasz linkiem wysłanym na Twój e-mail albo przez Google. Umowa o prowadzenie darmowego konta zaczyna się z pierwszym zalogowaniem i trwa bezterminowo.',
          'Konto jest dla jednej osoby. Nie udostępniaj nikomu hasła.',
          'Możesz je usunąć w każdej chwili przyciskiem „Usuń konto” na stronie [konta](/konto). To kończy umowę. Razem z kontem znika też dostęp do planu PRO.',
          'Osoba, która nie ma 18 lat, potrzebuje do zakupu zgody rodzica lub opiekuna.',
        ],
        'Nie wolno wprowadzać do serwisu treści bezprawnych, omijać zabezpieczeń, zakłócać jego działania ani automatycznie pobierać bazy zadań.',
        'Jeśli ktoś poważnie narusza regulamin, najpierw wysyłamy mail z prośbą o zaprzestanie i dajemy na to co najmniej 7 dni. Dopiero potem możemy zablokować konto. Od razu blokujemy tylko wtedy, gdy trzeba zatrzymać atak lub przejęcie konta. Od blokady możesz się odwołać mailem.',
      ],
    },
    {
      id: 'zakup',
      title: 'Zakup planu PRO',
      blocks: [
        [
          'Cenę końcową w złotych, razem z podatkami, widzisz przed zamówieniem. Nie ma dodatkowych opłat. Ceny nie dopasowujemy do osoby.',
          'Zamówienie składasz na stronie [konta](/konto) przyciskiem „Zamawiam z obowiązkiem zapłaty”. Wcześniej możesz sprawdzić zamówienie i z niego zrezygnować.',
          'Płacisz od razu, z góry, przez Stripe, metodami pokazanymi w oknie płatności. Danych karty nie widzimy.',
          'Umowę zawieramy po polsku, w chwili potwierdzenia płatności. Dostęp PRO włącza się wtedy od razu.',
          'Potwierdzenie umowy z pełną treścią regulaminu wysyłamy na Twój e-mail. Zachowaj tę wiadomość.',
          'Płatność jest jednorazowa. Nie ma abonamentu i nic nie odnawia się samo.',
        ],
        'Plan PRO nie ma daty końca. Umowa trwa, dopóki nie usuniesz konta, nie odstąpisz od umowy albo nie zakończymy prowadzenia serwisu.',
        'O zakończeniu serwisu powiemy mailem co najmniej 3 miesiące wcześniej. Jeśli od Twojego zakupu do dnia zamknięcia minie mniej niż 12 miesięcy, oddamy część ceny za brakujący do roku czas.',
      ],
    },
    {
      id: 'odstapienie',
      title: 'Odstąpienie od umowy w 14 dni',
      blocks: [
        'Możesz odstąpić od umowy w ciągu 14 dni od jej zawarcia, bez podawania przyczyny. Dotyczy to także planu PRO, z którego już korzystasz.',
        [
          'Najszybciej: na stronie [konta](/konto) kliknij „Odstąp od umowy tutaj” i potwierdź.',
          `Możesz też wysłać oświadczenie na ${email} albo pocztą. Wzór jest na końcu regulaminu, ale nie musisz go używać.`,
          'Termin jest zachowany, jeśli wyślesz oświadczenie przed jego końcem.',
        ],
        'Od razu wyślemy Ci mailem potwierdzenie. Zwrócimy całą zapłaconą kwotę najpóźniej w ciągu 14 dni od otrzymania oświadczenia, tą samą metodą płatności. Nie potrącamy nic za czas, w którym plan PRO już działał.',
        'Po odstąpieniu dostęp do planu PRO się kończy. Darmowe konto i postęp nauki zostają.',
      ],
    },
    {
      id: 'reklamacje',
      title: 'Reklamacje',
      blocks: [
        'Odpowiadamy za to, żeby serwis i plan PRO działały zgodnie z umową przez cały czas jej trwania. Dbamy o potrzebne aktualizacje, które wgrywają się same.',
        `Reklamację wyślij na ${email} albo pocztą na adres z punktu 1. Napisz, co nie działa, od kiedy i czego oczekujesz. Pomoże adres e-mail konta i nazwa przeglądarki, ale ich brak nie blokuje reklamacji.`,
        'Odpowiemy w ciągu 14 dni od jej otrzymania. Jeśli tego nie zrobimy, uznaje się, że reklamacja została przyjęta.',
        'Jeśli usługa jest niezgodna z umową, możesz żądać jej poprawienia. Zrobimy to na nasz koszt i w rozsądnym czasie. Gdy poprawa jest niemożliwa, nie udała się, trwa zbyt długo albo wada jest poważna, możesz zażądać obniżenia ceny lub odstąpić od umowy. Od umowy nie można odstąpić, gdy niezgodność jest nieistotna. Pieniądze oddamy w ciągu 14 dni.',
        'Podstawą tych praw jest rozdział 5b ustawy z 30 maja 2014 r. o prawach konsumenta.',
      ],
    },
    {
      id: 'prawa-autorskie',
      title: 'Zadania i teksty',
      blocks: [
        'Zadania, wyjaśnienia, poradniki, grafiki i kod chroni prawo autorskie. Nie dotyczy to przepisów i innych materiałów urzędowych.',
        'Możesz z nich korzystać do własnej nauki. Nie wolno ich odsprzedawać, publikować ani przekazywać innym, poza przypadkami dozwolonymi w ustawie, na przykład cytatem z podaniem źródła.',
        'Własne pytania, które wczytujesz do aplikacji, zostają na Twoim urządzeniu i należą do Ciebie.',
      ],
    },
    {
      id: 'zmiany',
      title: 'Zmiany serwisu i regulaminu',
      blocks: [
        'Możemy zmienić działanie planu PRO, gdy wymaga tego zmiana przepisów lub zasad rekrutacji, bezpieczeństwo, zmiana techniczna u naszych dostawców albo poprawa treści i funkcji. Taka zmiana nic Cię nie kosztuje i o niej poinformujemy.',
        'Jeśli zmiana wyraźnie pogorszy korzystanie z planu PRO, napiszemy o niej wcześniej mailem. Możesz wtedy wypowiedzieć umowę w ciągu 30 dni i dostać zwrot na zasadach z ustawy.',
        'Regulamin możemy zmienić z tych samych powodów albo gdy zmieniają się dane sprzedawcy. O zmianie napiszemy mailem do osób z kontem co najmniej 14 dni wcześniej. Jeśli się nie zgadzasz, możesz usunąć konto.',
        'Do zakupu stosuje się regulamin z dnia zamówienia. Późniejsza zmiana nie odbiera praw z opłaconego planu.',
      ],
    },
    {
      id: 'spory',
      title: 'Spory i prawo',
      blocks: [
        'Stosujemy prawo polskie. Jeśli mieszkasz w innym państwie Unii, zachowujesz ochronę, której nie wolno wyłączyć umową według prawa tego państwa. Sprawę rozstrzyga sąd właściwy według ogólnych przepisów.',
        'Jeśli kupujesz prywatnie, możesz bezpłatnie poprosić o pomoc:',
        [
          'miejskiego lub powiatowego rzecznika konsumentów,',
          'wojewódzki inspektorat Inspekcji Handlowej, który prowadzi mediacje i stały sąd polubowny,',
          'Europejskie Centrum Konsumenckie, gdy mieszkasz w innym państwie Unii.',
        ],
        'Udział w takim postępowaniu jest dobrowolny dla obu stron. Adresy i opis procedur są na stronie uokik.gov.pl.',
      ],
    },
    {
      id: 'dane',
      title: 'Dane osobowe',
      blocks: [
        'Jakie dane przetwarzamy, po co i jak długo, opisuje [polityka prywatności](/prywatnosc).',
      ],
    },
    {
      id: 'wzor',
      title: 'Wzór odstąpienia od umowy',
      blocks: [
        'Wypełnij i odeślij ten tekst tylko wtedy, gdy chcesz odstąpić od umowy.',
        [
          `Adresat: ${seller}, e-mail: ${email}`,
          `Informuję o odstąpieniu od umowy o świadczenie usługi: plan PRO w serwisie ${SITE.name}`,
          'Data zawarcia umowy:',
          'Imię i nazwisko:',
          'Adres:',
          'Adres e-mail konta (niewymagany, ułatwi zwrot):',
          'Data:',
          'Podpis (tylko w wersji papierowej):',
        ],
      ],
    },
  ],
};
