import { randomToken, startSession } from './auth';
import { ApiError, Env } from './env';

const COOKIE = '__Host-google';
const MINUTES = 10;

export const googleOn = (env: Env): boolean => !!env.GOOGLE_CLIENT_ID && !!env.GOOGLE_CLIENT_SECRET;

const callback = (env: Env) => `${env.SITE_URL}/api/auth/google/callback`;

const setCookie = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

function redirect(to: string, ...cookies: string[]): Response {
  const headers = new Headers({ Location: to, 'Cache-Control': 'no-store' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

const base64url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

/** Początek logowania. Losowe wartości zostają w ciasteczku, żeby powrót pasował do tej przeglądarki. */
export async function googleStart(env: Env): Promise<Response> {
  if (!googleOn(env)) throw new ApiError(404, 'Logowanie przez Google jest wyłączone.');
  const [state, nonce, verifier] = [randomToken(), randomToken(), randomToken()];
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: callback(env),
    response_type: 'code',
    scope: 'openid email',
    state,
    nonce,
    code_challenge: base64url(challenge),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return redirect(url.href, setCookie([state, nonce, verifier].join('.'), MINUTES * 60));
}

interface Claims {
  iss?: string;
  aud?: string;
  exp?: number;
  nonce?: string;
  email?: string;
  email_verified?: boolean;
  /** Domena organizacji w Google Workspace. */
  hd?: string;
}

function decode(token: unknown): Claims {
  const part = typeof token === 'string' ? token.split('.')[1] : undefined;
  if (!part) throw new Error('brak id_token');
  const text = atob(part.replaceAll('-', '+').replaceAll('_', '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (c) => c.charCodeAt(0))));
}

/** Powrót z Google. Każdy wynik kończy się na stronie konta, bo to zwykłe przejście w przeglądarce. */
export async function googleCallback(req: Request, env: Env): Promise<Response> {
  const page = `${env.SITE_URL}/konto`;
  const fail = (reason: string) => redirect(`${page}#google=${reason}`, setCookie('', 0));
  if (!googleOn(env)) return fail('blad');

  const query = new URL(req.url).searchParams;
  const saved = (req.headers.get('Cookie') ?? '')
    .split(/;\s*/)
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const [state, nonce, verifier] = saved?.split('.') ?? [];
  if (!state || !nonce || !verifier || query.get('state') !== state) return fail('blad');
  if (query.get('error') === 'access_denied') return fail('anulowano');
  const code = query.get('code');
  if (!code) return fail('blad');

  let claims: Claims;
  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID!,
        client_secret: env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: callback(env),
        grant_type: 'authorization_code',
        code_verifier: verifier,
      }),
    });
    if (!res.ok) throw new Error(`token ${res.status}`);
    // Token przyszedł prosto z Google po HTTPS, więc jego podpisu nie trzeba sprawdzać osobno.
    claims = decode((await res.json<{ id_token?: string }>()).id_token);
  } catch (e) {
    console.error('google', e);
    return fail('blad');
  }
  const issuer =
    claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  if (
    !issuer ||
    claims.aud !== env.GOOGLE_CLIENT_ID ||
    claims.nonce !== nonce ||
    !((claims.exp ?? 0) * 1000 > Date.now())
  )
    return fail('blad');

  const email = claims.email?.trim().toLowerCase();
  // Google ręczy za skrzynki Gmail i Workspace. Inny adres mógł od rejestracji zmienić właściciela,
  // a konto z zakupem jest przypisane do adresu, więc wtedy trzeba potwierdzić skrzynkę linkiem.
  const owned = !!email && (/@(gmail|googlemail)\.com$/.test(email) || !!claims.hd);
  if (claims.email_verified !== true || !owned) return fail('adres');
  return redirect(page, await startSession(env, email), setCookie('', 0));
}
