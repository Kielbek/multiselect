# KursDoPolicji.pl

Serwis dla kandydatów do Policji: test wiedzy, trening przed badaniem psychologicznym, nauka z powtórkami, kalkulator punktów, terminy rekrutacji i poradniki ze źródłami. Działa też bez internetu. Angular (standalone, Signals, prerendering), TypeScript, Tailwind CSS 4.

**To niezależny materiał treningowy.** Pytania są autorskie, nie pochodzą z testu MultiSelect-R, a aplikacja nie jest powiązana z Policją ani z wydawcą testu.

## Uruchomienie

```bash
npm install
npm start          # http://localhost:4200
npm test           # testy jednostkowe (Vitest)
npm run build      # dist/kursdopolicji
```

## Konta i płatności lokalnie

```bash
cp .dev.vars.example .dev.vars
npm run server     # API na http://localhost:8787, linki do ustawienia hasła wypisuje w terminalu
npm start          # w drugim terminalu, strona na http://localhost:4200
npm run test:server
npm run test:node   # te same testy API na serwerze Node, jak w Dockerze
```

## Publikacja na własnym serwerze

Układ jest taki jak w AsystentPracy.pl: Docker, wspólny Caddy w `/srv/proxy` i aplikacje w `/srv/apps`. GitHub Actions po testach buduje obraz `ghcr.io/kielbek/kursdopolicji`, a serwer go pobiera. Baza to plik SQLite w `/srv/apps/kursdopolicji/data`.

1. W panelu domeny ustaw rekordy `A` dla `kursdopolicji.pl` i `www` na IP serwera.
2. Na serwerze:

```bash
git clone https://github.com/Kielbek/multiselect.git ~/multiselect
```

```bash
bash ~/multiselect/deploy/scripts/install.sh
```

Gdy obrazu nie da się pobrać, zaloguj serwer (`docker login ghcr.io -u kielbek`, zamiast hasła token z uprawnieniem `read:packages`) albo zbuduj na miejscu: `install.sh --build`.

3. Każda następna wersja:

```bash
bash ~/multiselect/deploy/scripts/update.sh
```

### Klucze

Wpisz je w `/srv/apps/kursdopolicji/.env`, potem uruchom tam `docker compose up -d`. Bez kluczy strona, poradniki i darmowy trening działają.

| Zmienna                                      | Do czego                              | Skąd                                 |
| -------------------------------------------- | ------------------------------------- | ------------------------------------ |
| `RESEND_API_KEY`, `MAIL_FROM`                | Zakładanie kont, hasła, przypomnienia | resend.com, po zweryfikowaniu domeny |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`   | Logowanie przez Google                | Google Cloud, opis niżej             |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Płatności                             | dashboard.stripe.com                 |

`MAIL_LOG=1` nie wysyła maili, tylko pokazuje je w `docker logs kursdopolicji`. Usuń ten wiersz po wpisaniu klucza Resend.

W Stripe włącz karty, BLIK i Przelewy24. Dodaj webhook `https://kursdopolicji.pl/api/stripe/webhook` ze zdarzeniami `checkout.session.completed`, `checkout.session.async_payment_succeeded` i `charge.refunded`.

### Przed sprzedażą

1. Ustaw repozytorium i pakiet na GitHubie jako prywatne. `server/questions-pro.json` zawiera płatne pytania.
2. Wpisz dane sprzedawcy i e-mail w `src/app/core/config/site.config.ts`. Bez nich zakup jest zablokowany.
3. Zrób zakup kluczami testowymi, odstąp od umowy i dopiero wtedy wstaw klucze produkcyjne.
4. Regulamin (`terms.component.ts`) i prywatność (`privacy.component.ts`) to projekty. Powinien je sprawdzić prawnik.
5. Dodaj domenę w Google Search Console i zgłoś `sitemap.xml`.

### Kopie

Co godzinę powstaje spójna kopia `data/kopia.db`. `backup.sh` z AsystentPracy pakuje co noc cały katalog `data`, więc obejmie też tę aplikację. Przy odtwarzaniu zatrzymaj kontener, usuń `baza.db`, `baza.db-wal` i `baza.db-shm`, a `kopia.db` zapisz jako `baza.db`.

### Inne sposoby

`server/node` uruchamia ten sam kod co worker. Aplikacja nadal działa też na Cloudflare Workers z bazą D1 (`wrangler.jsonc`, `npm run deploy`), ale sprawdzanie haseł wymaga tam płatnego planu.

## Logowanie przez Google

Bez kluczy przycisk się nie pokazuje, a logowanie hasłem działa dalej.

1. Wejdź na https://console.cloud.google.com i utwórz projekt.
2. W „Google Auth Platform” uzupełnij nazwę, e-mail, stronę, adres `/prywatnosc` i `/regulamin`. Zakres to tylko `openid` i `email`.
3. Utwórz klienta typu „Web application”. Dodaj adresy powrotu:
   - `https://kursdopolicji.pl/api/auth/google/callback`
   - `http://localhost:4200/api/auth/google/callback` do testów
4. Lokalnie wpisz klucze do `.dev.vars`, a na serwerze do `/srv/apps/kursdopolicji/.env`.
5. Opublikuj aplikację w zakładce „Audience”. Do tego czasu zalogują się tylko dodani testerzy.

Google loguje na to samo konto co hasło. Działa dla adresów Gmail i Google Workspace. Przy innym adresie trzeba założyć konto z hasłem.

## Nowy poradnik

Dodaj plik `.md` w `src/content/poradniki/` albo `src/content/jednostki/`. Najprościej skopiować istniejący. Numer w nazwie pliku ustala kolejność.

- Źródło dopisz do `src/content/sources.json`, a w tekście wstaw `[^klucz]`. Numerację i listę źródeł robi skrypt.
- `art` to nazwa rysunku z `src/app/shared/ui/scenes.ts`. W treści rysunek wstawia `![opis](rys:nazwa)`.
- `topic` wybiera dział na liście: `nabor`, `miasta`, `testy` albo `sluzba`.
- `cta` wybiera przycisk treningu: `diagnostic`, `mini-knowledge`, `mini-verbal`, `mini-figural` lub `pair-preview`.
- `![pytanie](grafika-001)` wstawia zadanie graficzne z bazy.
- Po zmianie treści zaktualizuj `updated`.
- Po dodaniu artykułu, zmianie tytułu albo rysunku uruchom `npm run og`. Zrobi obrazki do udostępniania linków w `public/og`. Potrzebuje Playwright z Chromium zainstalowanego globalnie.

`npm run content` zatrzyma się na nieznanym źródle, martwym linku wewnętrznym albo opisie o złej długości.

## Nauka

`src/app/core/logic/study.ts` planuje powtórki po 1, 3, 7, 14 i 30 dniach. Błąd wraca od razu. Data testu rozkłada nowe zadania na pozostałe dni, a ostatnie trzy zostawia na powtórki. Dotyczy to tylko zadań z kluczem, nie pytań o cechy.

## Struktura

| Ścieżka                                          | Zawartość                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| `src/app/core/models/question.model.ts`          | Typy pytań, sesji, raportu i planu                                 |
| `src/app/core/logic/`                            | Czyste funkcje: walidacja, losowanie i rozrzucanie par, punktacja  |
| `src/app/core/services/plan.service.ts`          | Plan FREE/PRO, demo, mapa funkcji do planów                        |
| `src/app/core/services/question-bank.service.ts` | Baza, import paczek, filtrowanie                                   |
| `src/app/core/services/test-engine.service.ts`   | Przebieg sesji, zegar, blokada cofania, raport                     |
| `src/app/core/guards/plan.guard.ts`              | Strażnicy tras                                                     |
| `src/app/core/services/account.service.ts`       | Konto, zakup, uprawnienie z serwera                                |
| `src/app/shared/ui/empty-state.component.ts`     | Ilustracje i puste stany                                           |
| `src/app/shared/ui/skeleton.component.ts`        | Szkielety wczytywania                                              |
| `server/`                                        | API: logowanie, płatności, pytania PRO, testy                      |
| `src/app/core/services/seo.strategy.ts`          | Tytuły, opisy, adresy kanoniczne, dane strukturalne                |
| `src/app/features/`                              | Strona główna, poradniki, pulpit, sesja, raport, rekrutacja, konto |
| `src/app/core/logic/recruitment.ts`              | Etapy naboru, dokumenty, terminy ponownego podejścia, kalendarz    |
| `src/app/core/logic/points.ts`                   | Normy sprawności i punkty z rozporządzenia                         |
| `server/reminders.ts`                            | Przypomnienia mailem: ustawienia, wysyłka co godzinę, wypisanie    |
| `tools/pwa/sw.js`                                | Praca bez internetu; wersję i listę plików wstawia build           |
| `src/content/`                                   | Treść poradników i źródła                                          |
| `public/assets/questions.json`                   | 85 darmowych pytań                                                 |
| `server/questions-pro.json`                      | 1312 pytań PRO                                                     |
| `tools/bank/`                                    | Źródła bazy i generator zadań graficznych oraz logicznych          |
| `public/assets/prompt-pytania.md`                | Szablon promptu do nowych paczek                                   |

## Rozbudowa bazy

Oba pliki z pytaniami powstają ze skryptu, więc nie edytuj ich ręcznie:

```bash
npm run bank                                # odtwarza obecną bazę
npm run bank -- --figural 400 --logic 250   # więcej zadań z generatora
```

- **Zadania graficzne i logiczne** układa generator. Zna regułę, więc zna też klucz. Większa liczba nie wymaga pisania treści. Uwaga: zmiana `--logic` lub `--figural` zmienia też starsze zadania, więc zapisane powtórki przestaną do nich pasować. Bezpiecznie rośnie tylko `--reasoning`.
- **Zdania o cechach i słowa** są w `tools/bank/statements.txt`, `singles.txt`, `verbal.txt` i `words.txt`. Nowe pytanie to jeden wiersz. Nowe słowa dopisuj na końcu `words.txt`, z nagłówkiem typu, żeby starsze zadania zachowały swoje numery.
- **Test wiedzy** jest w `tools/bank/knowledge.txt`, razem z podstawą prawną. Opiera się na przepisach z grudnia 2026, więc po zmianie ustawy lub rozporządzenia trzeba go sprawdzić.
- **Paczki z ChatGPT lub innego modelu:** skopiuj szablon z zakładki „Baza pytań”, generuj po 40–50 pytań i zaimportuj plik. Walidator sprawdza format, ale nie poprawność klucza, więc przeczytaj wynik. Figury model opisuje danymi, nie obrazem.

`npm test` niezależnie sprawdza klucze matryc i obrotów.

## Jak działa dostęp PRO

- Darmowe pytania są w publicznym `public/assets/questions.json`. Pytania PRO wydaje tylko `GET /api/questions`, po sprawdzeniu sesji i opłaconego zamówienia.
- Logowanie to e-mail i hasło (`server/auth.ts`, `server/password.ts`). Hasło ustawia się po kliknięciu w link z maila, ważny 15 minut. Tak samo zakłada się konto i odzyskuje hasło. W bazie są tylko skróty haseł (PBKDF2, 300 000 iteracji) i tokenów.
- Nowe hasło wylogowuje inne urządzenia. Po 10 złych próbach na adres trzeba odczekać 15 minut.
- Dostęp włącza wyłącznie podpisany webhook Stripe, nigdy sam powrót z płatności. PRO nie ma daty końca: konto ma je, dopóki ma opłacone zamówienie bez zwrotu.
- Zwrot pełnej kwoty odbiera dostęp. Częściowy zwrot i spór (chargeback) trzeba obsłużyć ręcznie.
- „Odstąp od umowy tutaj” działa 14 dni i sam zleca zwrot. Gdy Stripe odmówi, wiadomość trafia na e-mail sprzedawcy.
- Kupujący widzi pytania w swojej przeglądarce, więc może je skopiować. Serwer chroni tylko przed pobraniem bez zakupu.
- Pytania PRO są też zapisane w przeglądarce do pracy bez internetu. Znikają po wylogowaniu, zwrocie i odmowie serwera.
- Postęp nauki zostaje w przeglądarce. Po włączeniu na stronie konta powtórki, dni nauki i data testu zapisują się też na serwerze (`server/progress.ts`), a urządzenia łączą zmiany funkcją `mergeStudy`. Odpowiedzi na pytania o cechy, raporty i etapy rekrutacji nigdy nie trafiają na serwer.

## Raport dla właściciela

W poniedziałek o 7:00 serwer wysyła na `email` z `site.config.ts` liczbę nowych kont, sprzedaż, odstąpienia i zwroty w toku (`server/report.ts`). Bez danych osób. Gdy `email` jest pusty, raport nie wychodzi.
