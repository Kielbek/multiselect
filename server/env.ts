export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  SITE_URL: string;
  MAIL_FROM: string;
  PRO_PRICE: number;
  /** Imię, nazwisko i adres właściciela, a przy firmie także NIP. Widoczne na stronie. */
  OPERATOR?: string;
  CONTACT_EMAIL?: string;
  /** Potrzebny do sprzedaży: art. 12 ustawy o prawach konsumenta. */
  CONTACT_PHONE?: string;
  /** Tylko lokalnie: wypisz mail w konsoli. */
  MAIL_LOG?: string;
  RESEND_API_KEY?: string;
  /** Logowanie przez Google. Bez obu wartości przycisk się nie pokazuje. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
}

export interface User {
  id: string;
  email: string;
  /** 1, gdy konto ma hasło. Konto z Google może go nie mieć. */
  password: 0 | 1;
  /** 1, gdy jest opłacone zamówienie. Dostęp nie ma daty końca. */
  pro: 0 | 1;
  /** 1, gdy postęp nauki jest zapisywany na koncie. */
  sync: 0 | 1;
}

export const DAY = 86_400_000;

/** Błąd, którego treść może zobaczyć użytkownik. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
