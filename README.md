# MultiSelect Trainer PRO

Trening przed badaniem psychologicznym kandydatów do służby w Policji. Angular (standalone, Signals), TypeScript, Tailwind CSS 4.

**To niezależny materiał treningowy.** Pytania są autorskie, nie pochodzą z testu MultiSelect-R, a aplikacja nie jest powiązana z Policją ani z wydawcą testu.

## Uruchomienie

```bash
npm install
npm start          # http://localhost:4200
npm test           # testy jednostkowe (Vitest)
npm run build      # dist/multiselect-trainer
```

Aplikacja używa zwykłych adresów, więc serwer produkcyjny musi zwracać `index.html` dla nieznanych ścieżek.

## Struktura

| Ścieżka | Zawartość |
| --- | --- |
| `src/app/core/models/question.model.ts` | Typy pytań, sesji, raportu i planu |
| `src/app/core/logic/` | Czyste funkcje: walidacja, losowanie i rozrzucanie par, punktacja |
| `src/app/core/services/plan.service.ts` | Plan FREE/PRO, demo, mapa funkcji do planów |
| `src/app/core/services/question-bank.service.ts` | Baza, import paczek, filtrowanie |
| `src/app/core/services/test-engine.service.ts` | Przebieg sesji, zegar, blokada cofania, raport |
| `src/app/core/guards/plan.guard.ts` | Strażnicy tras |
| `src/app/core/config/billing.config.ts` | Ustawienia płatności i demo |
| `src/app/features/` | Pulpit, sesja, raport, rozmowa, baza, metodologia |
| `public/assets/questions.json` | 726 pytań: 45 FREE, 681 PRO, 115 par kontrolnych, 200 zadań graficznych |
| `tools/bank/` | Źródła bazy i generator zadań graficznych oraz logicznych |
| `public/assets/prompt-pytania.md` | Szablon promptu do nowych paczek |

## Rozbudowa bazy

`questions.json` powstaje ze skryptu, więc nie edytuj go ręcznie:

```bash
npm run bank                                # odtwarza obecną bazę
npm run bank -- --figural 400 --logic 250   # więcej zadań z generatora
```

- **Zadania graficzne i logiczne** układa generator. Zna regułę, więc zna też klucz. Większa liczba nie wymaga pisania treści.
- **Zdania o cechach i słowa** są w `tools/bank/statements.txt`, `singles.txt` i `verbal.txt`. Nowe pytanie to jeden wiersz.
- **Paczki z ChatGPT lub innego modelu:** skopiuj szablon z zakładki „Baza pytań”, generuj po 40–50 pytań i zaimportuj plik. Walidator sprawdza format, ale nie poprawność klucza, więc przeczytaj wynik. Figury model opisuje danymi, nie obrazem.

`npm test` niezależnie sprawdza klucze matryc i obrotów.

## Płatności

Bramki w przeglądarce (`PlanService`, strażnicy, `TestEngineService`) porządkują interfejs, ale **nie chronią treści**: `questions.json` jest publiczny, a localStorage da się zmienić. Przed sprzedażą:

1. Przygotuj logowanie i serwer z trzema adresami:
   - `POST /api/checkout` tworzy sesję Stripe Checkout z `client_reference_id` użytkownika i zwraca `{ "url": "…" }`,
   - `POST /api/stripe/webhook` sprawdza podpis (`stripe.webhooks.constructEvent` na surowym body) i zapisuje uprawnienie po `checkout.session.completed`, a cofa je po zwrocie lub końcu subskrypcji,
   - `GET /api/entitlement` zwraca `{ "active": true, "expiresAt": 1790000000000 }` (milisekundy albo `null`).
2. Przenieś pytania PRO na serwer i wydawaj je dopiero po sprawdzeniu uprawnienia.
3. Uzupełnij `billing.config.ts` i ustaw `demoEnabled: false`.

Klucze Stripe trzymaj wyłącznie na serwerze.
