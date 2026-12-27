import { ApiError, DAY, Env, User, json } from './env';
import { sendMail } from './mail';

const COOKIE = '__Host-session';
const SESSION_DAYS = 60;
const TOKEN_MINUTES = 15;
const EMAIL = /^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[^\s@<>()",;:\\]{2,}$/;

export function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, (c) =>
    c === '+' ? '-' : c === '/' ? '_' : '',
  );
}

/** W bazie są tylko skróty, więc jej wyciek nie daje dostępu do kont. */
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const cookie = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

function sessionToken(req: Request): string | null {
  const found = (req.headers.get('Cookie') ?? '')
    .split(/;\s*/)
    .find((c) => c.startsWith(`${COOKIE}=`));
  return found?.slice(COOKIE.length + 1) || null;
}

export async function currentUser(req: Request, env: Env): Promise<User | null> {
  const token = sessionToken(req);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT u.id, u.email,
       EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id AND o.status = 'paid') AS pro,
       EXISTS (SELECT 1 FROM progress p WHERE p.user_id = u.id) AS sync
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.hash = ? AND s.expires_at > ?`,
  )
    .bind(await sha256(token), Date.now())
    .first<User>();
}

export async function requireUser(req: Request, env: Env): Promise<User> {
  const user = await currentUser(req, env);
  if (!user) throw new ApiError(401, 'Zaloguj się ponownie.');
  return user;
}

export async function requestLink(req: Request, env: Env, body: { email?: unknown }) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email))
    throw new ApiError(400, 'Wpisz poprawny adres e-mail.');
  const now = Date.now();
  const ip = await sha256(req.headers.get('CF-Connecting-IP') ?? 'local');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_tokens WHERE created_at < ?').bind(now - DAY),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
  ]);

  const token = randomToken();
  const hash = await sha256(token);
  // Limit i zapis w jednym poleceniu, żeby równoległe żądania go nie ominęły.
  const saved = await env.DB.prepare(
    `INSERT INTO login_tokens (hash, email, ip, created_at, expires_at)
     SELECT ?1, ?2, ?3, ?4, ?5
     WHERE (SELECT COUNT(*) FROM login_tokens WHERE email = ?2 AND created_at > ?6) < 3
       AND (SELECT COUNT(*) FROM login_tokens WHERE ip = ?3 AND created_at > ?7) < 10`,
  )
    .bind(hash, email, ip, now, now + TOKEN_MINUTES * 60_000, now - 15 * 60_000, now - 3_600_000)
    .run();
  if (!saved.meta.changes)
    throw new ApiError(429, 'Za dużo prób. Odczekaj 15 minut i sprawdź też folder ze spamem.');

  try {
    // Token jest po „#”, więc nie trafia do logów serwera.
    await sendMail(env, email, 'Link do logowania', [
      'Kliknij, żeby się zalogować:',
      `${env.SITE_URL}/konto#token=${token}`,
      '',
      `Link działa ${TOKEN_MINUTES} minut i tylko raz.`,
      'Jeśli to nie Ty, zignoruj tę wiadomość.',
    ]);
  } catch (e) {
    console.error('mail', e);
    await env.DB.prepare('DELETE FROM login_tokens WHERE hash = ?').bind(hash).run();
    throw new ApiError(502, 'Nie udało się wysłać wiadomości. Spróbuj za chwilę.');
  }
  return json({ ok: true });
}

export async function verify(env: Env, body: { token?: unknown }) {
  const token = typeof body.token === 'string' ? body.token : '';
  const now = Date.now();
  // Usunięcie z RETURNING: link zadziała dokładnie raz.
  const used = await env.DB.prepare(
    'DELETE FROM login_tokens WHERE hash = ? AND expires_at > ? RETURNING email',
  )
    .bind(await sha256(token), now)
    .first<{ email: string }>();
  if (!used) throw new ApiError(400, 'Link wygasł albo był już użyty. Poproś o nowy.');

  return json({ ok: true }, 200, { 'Set-Cookie': await startSession(env, used.email) });
}

/** Zakłada konto, jeśli go nie ma, i zwraca ciasteczko sesji. Adres musi być już potwierdzony. */
export async function startSession(env: Env, email: string): Promise<string> {
  const now = Date.now();
  await env.DB.prepare(
    'INSERT INTO users (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING',
  )
    .bind(crypto.randomUUID(), email, now)
    .run();
  const session = randomToken();
  await env.DB.prepare(
    'INSERT INTO sessions (hash, user_id, expires_at) SELECT ?, id, ? FROM users WHERE email = ?',
  )
    .bind(await sha256(session), now + SESSION_DAYS * DAY, email)
    .run();
  return cookie(session, SESSION_DAYS * 86_400);
}

export async function logout(req: Request, env: Env) {
  const token = sessionToken(req);
  if (token)
    await env.DB.prepare('DELETE FROM sessions WHERE hash = ?')
      .bind(await sha256(token))
      .run();
  return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
}

export async function deleteAccount(req: Request, env: Env) {
  const user = await requireUser(req, env);
  await env.DB.batch([
    env.DB.prepare('UPDATE orders SET user_id = NULL WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM progress WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM reminders WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM login_tokens WHERE email = ?').bind(user.email),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ]);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
}
