export const SITE = {
  name: 'KursDoPolicji.pl',
  /** Podmieniany po buildzie na adres ze zmiennej SITE_URL. */
  url: 'https://site-url.invalid',
  /**
   * Dane sprzedawcy i administratora danych: nazwa, adres i rejestr, np. „Jan Kowalski, ul. …,
   * NIP …, wpis do CEIDG”. Bez nazwy, e-maila i telefonu sprzedaż się nie włączy.
   */
  operator: null as string | null,
  email: null as string | null,
  /** Wymagany przed sprzedażą przez art. 12 ustawy o prawach konsumenta. */
  phone: null as string | null,
};
