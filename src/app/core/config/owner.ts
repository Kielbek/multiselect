/**
 * Dane właściciela serwisu. Nie ma ich w repozytorium: są w `.env` na serwerze
 * (OPERATOR, CONTACT_EMAIL, CONTACT_PHONE), a server/node/app.mjs wstawia je do HTML-a przy starcie.
 */
export interface Owner {
  operator: string;
  email: string;
  /** Może być pusty. */
  phone: string;
}

/** Miejsca w gotowym HTML-u, które serwer zamienia na dane. */
export const OWNER_SLOTS: Owner = {
  operator: '__DANE_OPERATOR__',
  email: '__DANE_EMAIL__',
  phone: '__DANE_TELEFON__',
};

/** To, co widać, dopóki danych nie ma. */
export const OWNER_MISSING: Owner = {
  operator: '[imię, nazwisko i adres właściciela]',
  email: '[adres e-mail]',
  phone: '',
};

/** W przeglądarce dane ze strony, a przy budowaniu puste miejsca. Dzięki temu HTML się zgadza. */
function read(): Owner {
  // Ten plik czyta też serwer, który nie zna typów przeglądarki.
  const page = (
    globalThis as {
      document?: { getElementById(id: string): { textContent: string | null } | null };
    }
  ).document;
  const text = page?.getElementById('dane')?.textContent;
  try {
    return text ? (JSON.parse(text) as Owner) : OWNER_SLOTS;
  } catch {
    return OWNER_SLOTS;
  }
}

export const OWNER = read();
