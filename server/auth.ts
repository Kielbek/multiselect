import { ApiError, DAY, Env, User, json } from './env';
import { sendMail } from './mail';
import { checkPassword, hashPassword, validPassword } from './password';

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
    `SELECT u.id, u.email, u.password IS NOT NULL AS password,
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

const cleanEmail = (value: unknown) =>
  typeof value === 'string' ? value.trim().toLowerCase().slice(0, 255) : '';

/**
 * Klucz limitów. Jedno łącze IPv6 ma całą sieć /64, więc liczy się jej początek,
 * bo inaczej zmiana końcówki adresu omijałaby limit.
 */
export function network(ip: string): string {
  if (!ip.includes(':') || ip.includes('.')) return ip.replace(/^::ffff:/i, '');
  const [head, tail] = ip.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array<string>(zeros).fill('0'), ...right]
    .slice(0, 4)
    .map((part) => part.replace(/^0+(?=.)/, ''))
    .join(':');
}

const clientIp = (req: Request) => sha256(network(req.headers.get('CF-Connecting-IP') ?? 'local'));

/** Link do ustawienia hasła. Ten sam dla nowego konta i zapomnianego hasła, żeby nie zdradzać, czy konto istnieje. */
export async function requestLink(req: Request, env: Env, body: { email?: unknown }) {
  const email = cleanEmail(body.email);
  if (email.length > 254 || !EMAIL.test(email))
    throw new ApiError(400, 'Wpisz poprawny adres e-mail.');
  const now = Date.now();
  const ip = await clientIp(req);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_tokens WHERE created_at < ?').bind(now - DAY),
    env.DB.prepare('DELETE FROM login_attempts WHERE created_at < ?').bind(now - DAY),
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
    await sendMail(env, email, 'Ustaw hasło', [
      'Kliknij, żeby ustawić hasło do swojego konta:',
      `${env.SITE_URL}/konto#token=${token}`,
      '',
      `Link działa ${TOKEN_MINUTES} minut i tylko raz.`,
      'Jeśli to nie Ty, zignoruj tę wiadomość. Nic się nie zmieni.',
    ]);
  } catch (e) {
    console.error('mail', e);
    await env.DB.prepare('DELETE FROM login_tokens WHERE hash = ?').bind(hash).run();
    throw new ApiError(502, 'Nie udało się wysłać wiadomości. Spróbuj za chwilę.');
  }
  return json({ ok: true });
}

/** Ustawia hasło po kliknięciu w link z maila i loguje. Zakłada też nowe konto. */
export async function setPassword(env: Env, body: { token?: unknown; password?: unknown }) {
  // Najpierw hasło, żeby za krótkie nie zużyło jednorazowego linku.
  const plain = validPassword(body.password);
  const hash = await sha256(typeof body.token === 'string' ? body.token : '');
  const expired = () => new ApiError(400, 'Link wygasł albo był już użyty. Poproś o nowy.');
  // Skrót hasła jest celowo kosztowny, więc liczymy go tylko dla prawdziwego linku.
  const known = await env.DB.prepare('SELECT 1 FROM login_tokens WHERE hash = ? AND expires_at > ?')
    .bind(hash, Date.now())
    .first();
  if (!known) throw expired();
  const password = await hashPassword(plain);
  // Usunięcie z RETURNING: link zadziała dokładnie raz.
  const used = await env.DB.prepare(
    'DELETE FROM login_tokens WHERE hash = ? AND expires_at > ? RETURNING email',
  )
    .bind(hash, Date.now())
    .first<{ email: string }>();
  if (!used) throw expired();

  const { email } = used;
  // Nowe hasło wylogowuje wszędzie i unieważnia pozostałe linki.
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO users (id, email, created_at, password) VALUES (?, ?, ?, ?)
       ON CONFLICT (email) DO UPDATE SET password = excluded.password`,
    ).bind(crypto.randomUUID(), email, Date.now(), password),
    env.DB.prepare(
      'DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)',
    ).bind(email),
    env.DB.prepare('DELETE FROM login_tokens WHERE email = ?').bind(email),
    env.DB.prepare('DELETE FROM login_attempts WHERE email = ?').bind(email),
  ]);
  return json({ ok: true }, 200, { 'Set-Cookie': await startSession(env, email) });
}

export async function login(
  req: Request,
  env: Env,
  body: { email?: unknown; password?: unknown },
): Promise<Response> {
  const email = cleanEmail(body.email);
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  const ip = await clientIp(req);
  const now = Date.now();
  const since = now - 15 * 60_000;
  // Próba zapisuje się przed sprawdzeniem hasła, więc równoległe żądania nie ominą limitu.
  const attempt = await env.DB.prepare(
    `INSERT INTO login_attempts (id, email, ip, created_at)
     SELECT ?1, ?2, ?3, ?4
     WHERE (SELECT COUNT(*) FROM login_attempts WHERE email = ?2 AND created_at > ?5) < 10
       AND (SELECT COUNT(*) FROM login_attempts WHERE ip = ?3 AND created_at > ?5) < 30`,
  )
    .bind(crypto.randomUUID(), email, ip, now, since)
    .run();
  if (!attempt.meta.changes)
    throw new ApiError(429, 'Za dużo prób. Odczekaj 15 minut albo ustaw nowe hasło.');

  const user = await env.DB.prepare('SELECT password FROM users WHERE email = ?')
    .bind(email)
    .first<{ password: string | null }>();
  if (!(await checkPassword(password, user?.password ?? null)))
    throw new ApiError(401, 'Zły e-mail lub hasło.');
  await env.DB.prepare('DELETE FROM login_attempts WHERE email = ?').bind(email).run();
  return json({ ok: true }, 200, { 'Set-Cookie': await startSession(env, email) });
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
    env.DB.prepare('DELETE FROM login_attempts WHERE email = ?').bind(user.email),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ]);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
}
