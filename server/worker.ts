import {
  currentUser,
  deleteAccount,
  login,
  logout,
  requestLink,
  requireUser,
  setPassword,
} from './auth';
import { checkout, cleanUp, listOrders, salesOpen, webhook, withdraw } from './billing';
import { ApiError, Env, json } from './env';
import { MAX_PROGRESS, deleteProgress, getProgress, saveProgress } from './progress';
import { sendWeeklyReport } from './report';
import { getReminder, saveReminder, sendReminders, stopReminder } from './reminders';
import { googleCallback, googleOn, googleStart } from './google';
import proBank from './questions-pro.json';

const MAX_BODY = 4096;

async function me(req: Request, env: Env) {
  const user = await currentUser(req, env);
  return json({
    google: googleOn(env),
    price: { amount: Number(env.PRO_PRICE), open: salesOpen(env) },
    user: user && {
      email: user.email,
      password: !!user.password,
      active: !!user.pro,
      orders: await listOrders(env, user.id),
      sync: !!user.sync,
      reminder: await getReminder(env, user.id),
    },
  });
}

/** Jedyna droga do pytań PRO. */
async function questions(req: Request, env: Env) {
  const user = await requireUser(req, env);
  if (!user.pro) throw new ApiError(403, 'Plan PRO nie jest aktywny.');
  return json(proBank);
}

async function api(req: Request, env: Env, path: string): Promise<Response> {
  const route = `${req.method} ${path}`;
  if (route === 'GET /api/me') return me(req, env);
  if (route === 'GET /api/auth/google') return googleStart(env);
  if (route === 'GET /api/auth/google/callback') return googleCallback(req, env);
  if (route === 'GET /api/questions') return questions(req, env);
  if (route === 'GET /api/progress') return getProgress(req, env);
  if (route === 'POST /api/stripe/webhook') return webhook(req, env);
  // Wypisanie z maila przychodzi spoza strony i działa na tokenie z linku.
  if (path === '/api/reminders/stop') return stopReminder(req, env);
  if (req.method !== 'POST') throw new ApiError(404, 'Nie ma takiego adresu.');

  // Obca strona nie może działać w imieniu zalogowanej osoby.
  if (req.headers.get('Origin') !== new URL(env.SITE_URL).origin)
    throw new ApiError(403, 'Niedozwolone żądanie.');
  const text = await req.text();
  if (text.length > (path === '/api/progress' ? MAX_PROGRESS : MAX_BODY))
    throw new ApiError(413, 'Za duże żądanie.');
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text || '{}') ?? {};
  } catch {
    throw new ApiError(400, 'Zły format danych.');
  }
  switch (path) {
    case '/api/auth/request':
      return requestLink(req, env, body);
    case '/api/auth/password':
      return setPassword(env, body);
    case '/api/auth/login':
      return login(req, env, body);
    case '/api/auth/logout':
      return logout(req, env);
    case '/api/checkout':
      return checkout(req, env, body);
    case '/api/withdraw':
      return withdraw(req, env, body);
    case '/api/reminders':
      return saveReminder(req, env, body);
    case '/api/progress':
      return saveProgress(req, env, body);
    case '/api/progress/delete':
      return deleteProgress(req, env);
    case '/api/account/delete':
      return deleteAccount(req, env);
  }
  throw new ApiError(404, 'Nie ma takiego adresu.');
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await api(req, env, url.pathname);
      } catch (e) {
        if (e instanceof ApiError) return json({ error: e.message }, e.status);
        console.error(e);
        return json({ error: 'Coś poszło nie tak. Spróbuj ponownie.' }, 500);
      }
    }
    // Trening i konto: jedna powłoka, resztę robi przeglądarka.
    return env.ASSETS.fetch(new Request(new URL('/index.csr', url), { headers: req.headers }));
  },
  async scheduled(event: ScheduledController, env: Env): Promise<void> {
    // Osobno, żeby awaria jednego nie zatrzymała drugiego.
    const jobs = [cleanUp, sendReminders, sendWeeklyReport].map((job) =>
      job(env, event.scheduledTime),
    );
    for (const r of await Promise.allSettled(jobs))
      if (r.status === 'rejected') console.error(r.reason);
  },
} satisfies ExportedHandler<Env>;
