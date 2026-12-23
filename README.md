# MultiSelect Trainer PRO

Serwis dla kandydatów do Policji: trening przed badaniem psychologicznym, nauka z powtórkami i poradniki ze źródłami. Angular (standalone, Signals, prerendering), TypeScript, Tailwind CSS 4.

**To niezależny materiał treningowy.** Pytania są autorskie, nie pochodzą z testu MultiSelect-R, a aplikacja nie jest powiązana z Policją ani z wydawcą testu.

## Uruchomienie

```bash
npm install
npm start          # http://localhost:4200
npm test           # testy jednostkowe (Vitest)
npm run build      # dist/multiselect-trainer
```

## Publikacja

```bash
SITE_URL=https://twoja-domena.pl npm run build
```

Wynik w `dist/multiselect-trainer/browser` to statyczne pliki. Bez `SITE_URL` build pomija mapę witryny, adresy kanoniczne i dane strukturalne.

- Poradniki, jednostki, cennik i strona główna są gotowym HTML-em.
- Trening (`/pulpit`, `/trening`, `/sesja`, `/powtorki`, `/raport/*`, `/rozmowa`, `/baza`) działa w przeglądarce i ma `noindex`. Serwer musi dla tych adresów zwrócić `index.csr.html`. Netlify i Cloudflare Pages czytają to z `public/_redirects`, a na innym serwerze ustaw to ręcznie.
- Pozostałe nieznane adresy powinny dostać `404.html` z kodem 404.

Przed publikacją:

1. Wpisz dane sprzedawcy w `src/app/core/config/site.config.ts` i przygotuj regulamin sprzedaży.
2. Przeczytaj poradniki i porównaj liczby ze źródłami pod każdym z nich.
3. Dodaj domenę w Google Search Console i zgłoś `sitemap.xml`.

## Nowy poradnik

Dodaj plik `.md` w `src/content/poradniki/` albo `src/content/jednostki/`. Najprościej skopiować istniejący. Numer w nazwie pliku ustala kolejność.

- Źródło dopisz do `src/content/sources.json`, a w tekście wstaw `[^klucz]`. Numerację i listę źródeł robi skrypt.
- `cta` wybiera przycisk treningu: `diagnostic`, `mini-verbal`, `mini-figural` lub `pair-preview`.
- `![pytanie](grafika-001)` wstawia zadanie graficzne z bazy.
- Po zmianie treści zaktualizuj `updated`.

`npm run content` zatrzyma się na nieznanym źródle, martwym linku wewnętrznym albo opisie o złej długości.

## Nauka

`src/app/core/logic/study.ts` planuje powtórki po 1, 3, 7, 14 i 30 dniach. Błąd wraca od razu. Data testu rozkłada nowe zadania na pozostałe dni, a ostatnie trzy zostawia na powtórki. Dotyczy to tylko zadań z kluczem, nie pytań o cechy.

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
| `src/app/core/services/seo.strategy.ts` | Tytuły, opisy, adresy kanoniczne, dane strukturalne |
| `src/app/features/` | Strona główna, poradniki, pulpit, sesja, raport, rozmowa, baza |
| `src/content/` | Treść poradników i źródła |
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
