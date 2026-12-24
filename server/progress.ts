import { isStudy } from '../src/app/core/logic/study-state';
import { requireUser } from './auth';
import { ApiError, Env, json } from './env';

export const MAX_PROGRESS = 400_000;

interface Row {
  id: string;
  data: string;
  version: number;
}
const load = (env: Env, userId: string) =>
  env.DB.prepare('SELECT id, data, version FROM progress WHERE user_id = ?')
    .bind(userId)
    .first<Row>();
const view = (row: Row | null) =>
  row
    ? { id: row.id, version: row.version, data: JSON.parse(row.data) }
    : { id: null, version: 0, data: null };

export async function getProgress(req: Request, env: Env) {
  const user = await requireUser(req, env);
  return json(view(await load(env, user.id)));
}

/**
 * Zapis przechodzi tylko na znanej wersji. Inaczej 409 z aktualnym stanem, który urządzenie
 * łączy ze swoim i próbuje ponownie. Wersja 0 włącza zapisywanie.
 */
export async function saveProgress(req: Request, env: Env, body: Record<string, unknown>) {
  const user = await requireUser(req, env);
  const { data, version } = body;
  if (!isStudy(data) || !Number.isInteger(version)) throw new ApiError(400, 'Zły format danych.');
  const text = JSON.stringify(data);
  const now = Date.now();
  const saved = await (
    version === 0
      ? env.DB.prepare(
          `INSERT INTO progress (user_id, id, data, version, updated_at) VALUES (?, ?, ?, 1, ?)
           ON CONFLICT (user_id) DO NOTHING RETURNING id, version`,
        ).bind(user.id, crypto.randomUUID(), text, now)
      : env.DB.prepare(
          `UPDATE progress SET data = ?, version = version + 1, updated_at = ?
           WHERE user_id = ? AND version = ? RETURNING id, version`,
        ).bind(text, now, user.id, version)
  ).first<Pick<Row, 'id' | 'version'>>();
  return saved ? json(saved) : json(view(await load(env, user.id)), 409);
}

export async function deleteProgress(req: Request, env: Env) {
  const user = await requireUser(req, env);
  await env.DB.prepare('DELETE FROM progress WHERE user_id = ?').bind(user.id).run();
  return json({ ok: true });
}
