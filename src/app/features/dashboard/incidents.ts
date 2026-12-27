export const unknownAnswer = 'Nie można tego ustalić na podstawie tekstu';
type Question = { prompt: string; choices: string[]; correct: string; reason: string };
function ask(prompt: string, correct: string, other: string[], reason: string): Question {
  return {
    prompt,
    correct,
    choices: [...(correct === unknownAnswer ? [] : [correct]), ...other, unknownAnswer],
    reason,
  };
}
export const incidents = [
  {
    text: 'O 18:40 Marta Wolska zgłosiła brak roweru przy bibliotece na ul. Lipowej 8. Zostawiła go tam o 17:15. Paweł Lis widział przy stojaku mężczyznę w szarej kurtce.',
    questions: [
      ask(
        'Kto zgłosił brak roweru?',
        'Marta Wolska',
        ['Maria Wolska', 'Paweł Lis'],
        'Marta zgłosiła brak roweru, a Paweł opisał mężczyznę.',
      ),
      ask(
        'O której godzinie zniknął rower?',
        unknownAnswer,
        ['17:15', '18:40', '18:15'],
        'Podano czas pozostawienia roweru i zgłoszenia. Nie wiadomo, kiedy rower zniknął.',
      ),
      ask(
        'Gdzie stał rower?',
        'Przy bibliotece',
        ['Przy szkole', 'Przy aptece'],
        'Stojak znajdował się przy bibliotece na Lipowej 8.',
      ),
      ask(
        'Jakiego koloru była kurtka mężczyzny?',
        'Szarego',
        ['Granatowego', 'Czarnego'],
        'Paweł widział mężczyznę w szarej kurtce.',
      ),
    ],
  },
  {
    text: 'W sobotę o 9:20 na przystanku Parkowa Ewa Sikora znalazła czarny plecak. O 9:35 przekazała go kierowcy autobusu linii 16. W środku była książka z podpisem „Jan Mazur”.',
    questions: [
      ask(
        'Kto był właścicielem plecaka?',
        unknownAnswer,
        ['Jan Mazur', 'Ewa Sikora', 'Kierowca'],
        'Podpis w książce nie przesądza o własności plecaka.',
      ),
      ask(
        'Ile minut upłynęło od znalezienia plecaka do jego przekazania?',
        '15',
        ['10', '20'],
        'Od 9:20 do 9:35 minęło 15 minut.',
      ),
      ask(
        'Komu Ewa przekazała plecak?',
        'Kierowcy autobusu',
        ['Kontrolerowi', 'Janowi Mazurowi'],
        'Plecak odebrał kierowca linii 16.',
      ),
      ask(
        'Na którym przystanku znaleziono plecak?',
        'Parkowa',
        ['Polna', 'Plac Parkowy'],
        'W opisie wymieniono przystanek Parkowa.',
      ),
    ],
  },
  {
    text: 'O 21:05 patrol przyjechał na ul. Leśną 12. Anna Mróz z mieszkania nr 6 zgłosiła hałas na klatce schodowej. Przy wejściu stały dwie osoby. Gdy patrol wszedł do budynku, było już cicho.',
    questions: [
      ask(
        'W którym mieszkaniu mieszkała Anna Mróz?',
        'Nr 6',
        ['Nr 12', 'Nr 2'],
        '12 to numer budynku, a 6 to numer mieszkania.',
      ),
      ask(
        'Ile osób stało przy wejściu?',
        'Dwie',
        ['Trzy', 'Jedna'],
        'Przy wejściu stały dwie osoby.',
      ),
      ask(
        'Kto powodował hałas?',
        unknownAnswer,
        ['Anna Mróz', 'Osoby przy wejściu', 'Sąsiad z piętra wyżej'],
        'Obecność przy wejściu nie dowodzi, kto hałasował.',
      ),
      ask(
        'O której godzinie Anna zgłosiła hałas?',
        unknownAnswer,
        ['21:05', '21:00', '20:55'],
        '21:05 to godzina przyjazdu patrolu.',
      ),
    ],
  },
  {
    text: 'We wtorek o 14:10 na parkingu przy ul. Morskiej 3 Piotr Kaczmarek zauważył rysę na lewych drzwiach białego auta. Obok stał niebieski samochód. O 14:25 Piotr zadzwonił do ochrony.',
    questions: [
      ask(
        'Jakiego koloru było uszkodzone auto?',
        'Białego',
        ['Niebieskiego', 'Srebrnego'],
        'Niebieski samochód stał obok białego auta.',
      ),
      ask(
        'Którego dnia Piotr zauważył rysę?',
        'We wtorek',
        ['W środę', 'W poniedziałek'],
        'Zdarzenie opisano we wtorek.',
      ),
      ask(
        'Do kogo Piotr zadzwonił?',
        'Do ochrony',
        ['Do właściciela auta', 'Do ubezpieczyciela'],
        'O 14:25 zadzwonił do ochrony.',
      ),
      ask(
        'Które drzwi po lewej stronie były uszkodzone?',
        unknownAnswer,
        ['Przednie', 'Tylne', 'Przednie i tylne'],
        'Wiadomo tylko, że rysa była po lewej stronie.',
      ),
    ],
  },
  {
    text: 'O 7:50 przy południowej bramie parku Zofia Król zauważyła psa z czerwoną obrożą. Dziesięć minut później przy fontannie spotkała strażnika Adama Kota i opowiedziała mu o psie.',
    questions: [
      ask(
        'Gdzie Zofia zauważyła psa?',
        'Przy południowej bramie',
        ['Przy fontannie', 'Przy północnej bramie'],
        'Przy fontannie spotkała strażnika.',
      ),
      ask(
        'O której godzinie Zofia spotkała strażnika?',
        '8:00',
        ['7:50', '8:10'],
        'Spotkanie nastąpiło dziesięć minut po 7:50.',
      ),
      ask(
        'Jak nazywał się strażnik?',
        'Adam Kot',
        ['Antoni Kot', 'Adam Król'],
        'Strażnikiem był Adam Kot.',
      ),
      ask(
        'Jakiego koloru była sierść psa?',
        unknownAnswer,
        ['Rudego', 'Czarnego', 'Białego'],
        'Podano kolor obroży, ale nie opisano sierści.',
      ),
    ],
  },
  {
    text: 'W piątek o 16:30 Irena Nowak wsiadła do tramwaju linii 9 na przystanku Mostowa. Po dwóch przystankach zauważyła brak telefonu. O 16:45 zgłosiła to motorniczemu.',
    questions: [
      ask(
        'Gdzie Irena straciła telefon?',
        unknownAnswer,
        ['W tramwaju', 'Na Mostowej', 'Na drugim przystanku'],
        'Miejsce zauważenia braku telefonu nie musi być miejscem jego utraty.',
      ),
      ask('Którą linią jechała Irena?', '9', ['6', '16'], 'Wsiadła do tramwaju linii 9.'),
      ask(
        'Kiedy Irena zauważyła brak telefonu?',
        'Po dwóch przystankach',
        ['Przy wsiadaniu', 'Po jednym przystanku'],
        'Zauważyła to po przejechaniu dwóch przystanków.',
      ),
      ask(
        'O której godzinie powiadomiła motorniczego?',
        '16:45',
        ['16:30', '16:40'],
        'O 16:30 wsiadła, a o 16:45 zgłosiła brak telefonu.',
      ),
    ],
  },
  {
    text: 'O 22:15 na skrzyżowaniu ulic Długiej i Krótkiej zderzyły się taksówka i furgonetka. Lena Maj, pasażerka taksówki, zadzwoniła pod numer 112. Patrol dotarł na miejsce o 22:23.',
    questions: [
      ask(
        'Kto wezwał pomoc?',
        'Pasażerka taksówki',
        ['Kierowca taksówki', 'Kierowca furgonetki'],
        'Pod numer 112 zadzwoniła Lena Maj, która jechała taksówką jako pasażerka.',
      ),
      ask(
        'Który pojazd wjechał na czerwonym świetle?',
        unknownAnswer,
        ['Taksówka', 'Furgonetka', 'Oba pojazdy'],
        'Opis nie zawiera informacji o sygnalizacji świetlnej.',
      ),
      ask(
        'Ile minut po zderzeniu dotarł patrol?',
        '8',
        ['7', '12'],
        'Od 22:15 do 22:23 minęło osiem minut.',
      ),
      ask(
        'Na skrzyżowaniu których ulic doszło do zderzenia?',
        'Długiej i Krótkiej',
        ['Długiej i Prostej', 'Krótkiej i Polnej'],
        'W opisie wymieniono ulice Długą i Krótką.',
      ),
    ],
  },
  {
    text: 'Na dworcu w Toruniu o 12:05 Tomasz Wilk zgłosił zaginięcie córki. Ostatni raz widział ją przy kasie nr 4. Dziewczynka miała żółtą czapkę i zieloną kurtkę. O 12:14 odnalazła ją przy windzie pracownica dworca.',
    questions: [
      ask(
        'Gdzie ojciec ostatni raz widział córkę przed zgłoszeniem?',
        'Przy kasie nr 4',
        ['Przy windzie', 'Na peronie nr 4'],
        'Przy windzie dziewczynkę odnalazła pracownica dworca.',
      ),
      ask(
        'Jaki kolor miała czapka dziewczynki?',
        'Żółty',
        ['Zielony', 'Niebieski'],
        'Żółta była czapka, a zielona kurtka.',
      ),
      ask(
        'Jak miała na imię córka Tomasza?',
        unknownAnswer,
        ['Ola', 'Zosia', 'Maja'],
        'Podano imię ojca, ale nie córki.',
      ),
      ask(
        'O której godzinie odnaleziono dziewczynkę?',
        '12:14',
        ['12:05', '12:09'],
        'O 12:05 ojciec zgłosił zaginięcie. Dziewczynkę odnaleziono dziewięć minut później.',
      ),
    ],
  },
  {
    text: 'O 6:45 przy ul. Sadowej 17 dozorca Roman Bąk zauważył dym wydobywający się z okna na drugim piętrze. Wezwał straż pożarną. Przed przyjazdem strażaków na podwórze wyszło siedem osób.',
    questions: [
      ask(
        'Co było źródłem dymu?',
        unknownAnswer,
        ['Piekarnik', 'Instalacja elektryczna', 'Kominek'],
        'Wiadomo jedynie, z którego okna wydobywał się dym.',
      ),
      ask(
        'Kto wezwał straż pożarną?',
        'Roman Bąk',
        ['Robert Bąk', 'Roman Wilk'],
        'Straż wezwał dozorca Roman Bąk.',
      ),
      ask(
        'Z którego piętra wydobywał się dym?',
        'Z drugiego',
        ['Z pierwszego', 'Z trzeciego'],
        'Dozorca zauważył dym w oknie na drugim piętrze.',
      ),
      ask(
        'Ile osób zostało w budynku?',
        unknownAnswer,
        ['Siedem', 'Dwie', 'Nikt'],
        'Podano jedynie liczbę osób, które wyszły na podwórze.',
      ),
    ],
  },
  {
    text: 'W niedzielę o 15:50 na bulwarze w Gdyni rowerzysta minął ławkę nr 12 i skręcił w stronę mola. Chwilę później z jego torby wypadł portfel. Podniosła go Julia Baran i o 16:00 oddała patrolowi.',
    questions: [
      ask(
        'W którą stronę skręcił rowerzysta?',
        'W stronę mola',
        ['W stronę latarni', 'W stronę dworca'],
        'Po minięciu ławki rowerzysta skręcił w stronę mola.',
      ),
      ask('Jaki numer miała ławka?', '12', ['15', '21'], 'Rowerzysta minął ławkę nr 12.'),
      ask(
        'Ile pieniędzy było w portfelu?',
        unknownAnswer,
        ['50 zł', '120 zł', 'Portfel był pusty'],
        'W opisie nie wymieniono zawartości portfela.',
      ),
      ask(
        'Co wydarzyło się o 16:00?',
        'Julia przekazała portfel patrolowi',
        ['Rowerzysta minął ławkę', 'Julia podniosła portfel'],
        'Dokładną godzinę podano przy przekazaniu portfela patrolowi.',
      ),
    ],
  },
  {
    text: 'W środę o 23:56 ochroniarz Kamil Leśny usłyszał brzęk szkła przy tylnej bramie magazynu. Na miejscu znalazł rozbitą butelkę. O 00:04 zgłosił zdarzenie dyżurnemu. Kamera przy bramie była wyłączona od 22:30.',
    questions: [
      ask(
        'W którym dniu tygodnia dyżurny otrzymał zgłoszenie?',
        'W czwartek',
        ['W środę', 'We wtorek'],
        'Brzęk szkła usłyszano w środę, a zgłoszenie nastąpiło już po północy.',
      ),
      ask(
        'Jak długo kamera była wyłączona w chwili zgłoszenia?',
        '1 godzinę i 34 minuty',
        ['1 godzinę i 26 minut', '34 minuty'],
        'Od 22:30 do północy minęło 90 minut, a do zgłoszenia kolejne cztery.',
      ),
      ask(
        'Gdzie ochroniarz znalazł butelkę?',
        'Przy tylnej bramie',
        ['Przy głównym wejściu', 'W dyżurce'],
        'Kamil sprawdził miejsce, z którego usłyszał brzęk szkła, przy tylnej bramie magazynu.',
      ),
      ask(
        'Dlaczego kamera była wyłączona?',
        unknownAnswer,
        ['Z powodu awarii', 'Z powodu przeglądu', 'Z powodu przerwy w dostawie prądu'],
        'Podano godzinę wyłączenia kamery, ale nie przyczynę.',
      ),
    ],
  },
];
