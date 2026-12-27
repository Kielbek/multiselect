export const SITE = {
  name: 'KursDoPolicji.pl',
  /** Podmieniany po buildzie na adres ze zmiennej SITE_URL. */
  url: 'https://site-url.invalid',
  /**
   * Dane sprzedawcy i administratora danych: imię, nazwisko i adres, a przy firmie
   * także NIP i rejestr. Bez nich i bez e-maila sprzedaż się nie włączy.
   */
  operator: null as string | null,
  email: null as string | null,
  /**
   * Może zostać pusty, wtedy nigdzie się nie pokazuje. Sprzedaż włączy się dopiero z numerem,
   * bo wymaga go art. 12 ustawy o prawach konsumenta.
   */
  phone: null as string | null,
};
