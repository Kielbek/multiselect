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
];
