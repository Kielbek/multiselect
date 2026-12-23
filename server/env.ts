export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  SITE_URL: string;
  MAIL_FROM: string;
  PRO_PRICE: number;
  PRO_DAYS: number;
  /** Tylko lokalnie: wypisz mail w konsoli. */
  MAIL_LOG?: string;
  RESEND_API_KEY?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
}

export interface User {
  id: string;
  email: string;
  pro_until: number | null;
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
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
