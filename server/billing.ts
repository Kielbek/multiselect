import Stripe from 'stripe';
import { SITE } from '../src/app/core/config/site.config';
import { requireUser } from './auth';
import { ApiError, DAY, Env, json } from './env';
import { notifyOperator, sendMail } from './mail';

export const WITHDRAW_DAYS = 14;

interface Order {
  id: string;
  user_id: string | null;
  status: 'open' | 'paid' | 'withdrawn' | 'refunded';
  amount: number;
  days: number;
  created_at: number;
  paid_at: number | null;
  payment_intent: string | null;
}

const stripe = (env: Env) =>
  new Stripe(env.STRIPE_SECRET_KEY!, { httpClient: Stripe.createFetchHttpClient() });
const zl = (grosze: number) => `${(grosze / 100).toFixed(2).replace('.', ',')} zł`;
const date = (ms: number) =>
  new Date(ms).toLocaleString('pl-PL', {
    timeZone: 'Europe/Warsaw',
    dateStyle: 'long',
    timeStyle: 'short',
  });

/** Bez danych sprzedawcy nie wolno sprzedawać, więc sprzedaż jest wtedy wyłączona. */
export const salesOpen = (env: Env): boolean =>
  !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET && SITE.operator && SITE.email);

/** Dostęp wynika wyłącznie z opłaconych zamówień, więc powtórzony webhook niczego nie dolicza. */
async function recompute(env: Env, userId: string): Promise<number | null> {
  const { results } = await env.DB.prepare(
    `SELECT paid_at, days FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY paid_at`,
  )
    .bind(userId)
    .all<{ paid_at: number; days: number }>();
  let until: number | null = null;
  for (const o of results) until = Math.max(until ?? 0, o.paid_at) + o.days * DAY;
  await env.DB.prepare('UPDATE users SET pro_until = ? WHERE id = ?').bind(until, userId).run();
  return until;
}

export async function listOrders(env: Env, userId: string) {
  const { results } = await env.DB.prepare(
    `SELECT id, status, amount, days, paid_at FROM orders
     WHERE user_id = ? AND status <> 'open' ORDER BY paid_at DESC`,
  )
    .bind(userId)
    .all<Order>();
  return results.map((o) => ({
    id: o.id,
    status: o.status,
    amount: o.amount,
    days: o.days,
    paidAt: o.paid_at,
    withdrawUntil: o.status === 'paid' ? o.paid_at! + WITHDRAW_DAYS * DAY : null,
  }));
}

export async function checkout(req: Request, env: Env, body: { terms?: unknown }) {
  if (!salesOpen(env)) throw new ApiError(503, 'Sprzedaż PRO jeszcze nie ruszyła.');
  const user = await requireUser(req, env);
  if (body.terms !== true) throw new ApiError(400, 'Zaakceptuj regulamin.');
  const id = crypto.randomUUID();
  const amount = Number(env.PRO_PRICE);
  const days = Number(env.PRO_DAYS);
  await env.DB.prepare(
    `INSERT INTO orders (id, user_id, status, amount, days, created_at) VALUES (?, ?, 'open', ?, ?, ?)`,
  )
    .bind(id, user.id, amount, days, Date.now())
    .run();
  try {
    const session = await stripe(env).checkout.sessions.create(
      {
        mode: 'payment',
        locale: 'pl',
        customer_email: user.email,
        client_reference_id: id,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: 'pln',
              unit_amount: amount,
              product_data: { name: `${SITE.name}: plan PRO na ${days} dni` },
            },
          },
        ],
        success_url: `${env.SITE_URL}/konto?platnosc=ok`,
        cancel_url: `${env.SITE_URL}/konto`,
      },
      { idempotencyKey: id },
    );
    return json({ url: session.url });
  } catch (e) {
    console.error('checkout', e);
    await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
    throw new ApiError(502, 'Nie udało się otworzyć płatności. Spróbuj za chwilę.');
  }
}

export async function webhook(req: Request, env: Env) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) return json({}, 503);
  let event: Stripe.Event;
  try {
    event = await stripe(env).webhooks.constructEventAsync(
      await req.text(),
      req.headers.get('Stripe-Signature') ?? '',
      env.STRIPE_WEBHOOK_SECRET,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return json({ error: 'Zły podpis' }, 400);
  }
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const s = event.data.object;
      // Przelew może być potwierdzony później; przyjdzie wtedy osobne zdarzenie.
      if (s.payment_status === 'paid') await markPaid(env, s, event.created * 1000);
      break;
    }
    case 'charge.refunded': {
      const c = event.data.object;
      if (c.refunded) await markRefunded(env, String(c.payment_intent));
      break;
    }
  }
  return json({ received: true });
}

async function markPaid(env: Env, s: Stripe.Checkout.Session, paidAt: number): Promise<void> {
  const order = await env.DB.prepare(
    `UPDATE orders SET status = 'paid', paid_at = ?, payment_intent = ?
     WHERE id = ? AND status = 'open' RETURNING *`,
  )
    .bind(paidAt, String(s.payment_intent), s.client_reference_id)
    .first<Order>();
  if (!order) {
    // Powtórka zdarzenia: dostęp przeliczamy, bo poprzednia próba mogła się przerwać.
    const known = await env.DB.prepare('SELECT user_id FROM orders WHERE id = ?')
      .bind(s.client_reference_id)
      .first<{ user_id: string | null }>();
    if (known?.user_id) await recompute(env, known.user_id);
    return;
  }
  if (!order.user_id) {
    await notifyOperator(env, 'Płatność bez konta', [
      `Zamówienie ${order.id} opłacono po usunięciu konta. Zwróć płatność w Stripe.`,
    ]);
    return;
  }
  const until = await recompute(env, order.user_id);
  const user = await env.DB.prepare('SELECT email FROM users WHERE id = ?')
    .bind(order.user_id)
    .first<{ email: string }>();
  await sendMail(env, user!.email, 'Potwierdzenie zakupu planu PRO', [
    `Zamówienie: ${order.id}`,
    `Plan PRO na ${order.days} dni, cena ${zl(order.amount)}.`,
    `Dostęp do: ${date(until!)}.`,
    '',
    `Masz ${WITHDRAW_DAYS} dni na odstąpienie od umowy bez podania przyczyny.`,
    `Zrobisz to na stronie ${env.SITE_URL}/konto. Zwracamy całą kwotę.`,
    `Regulamin: ${env.SITE_URL}/regulamin`,
  ]).catch((e) => console.error('mail', e));
}

async function markRefunded(env: Env, paymentIntent: string): Promise<void> {
  const order = await env.DB.prepare(
    `UPDATE orders SET status = 'refunded' WHERE payment_intent = ? RETURNING *`,
  )
    .bind(paymentIntent)
    .first<Order>();
  if (order?.user_id) await recompute(env, order.user_id);
}

/** Odstąpienie jest skuteczne od razu. Zwrot, który się nie uda, trafia do sprzedawcy. */
export async function withdraw(req: Request, env: Env, body: { orderId?: unknown }) {
  const user = await requireUser(req, env);
  const now = Date.now();
  const order = await env.DB.prepare(
    `UPDATE orders SET status = 'withdrawn', withdrawn_at = ?
     WHERE id = ? AND user_id = ? AND status = 'paid' AND paid_at > ? RETURNING *`,
  )
    .bind(now, String(body.orderId ?? ''), user.id, now - WITHDRAW_DAYS * DAY)
    .first<Order>();
  if (!order) throw new ApiError(409, 'Od tej umowy nie można już odstąpić na tej stronie.');
  await recompute(env, user.id);
  try {
    await stripe(env).refunds.create(
      { payment_intent: order.payment_intent! },
      { idempotencyKey: `refund-${order.id}` },
    );
  } catch (e) {
    await notifyOperator(env, 'Zwrot wymaga ręcznej obsługi', [
      `Zamówienie ${order.id}, płatność ${order.payment_intent}: ${String(e)}`,
    ]);
  }
  await sendMail(env, user.email, 'Potwierdzenie odstąpienia od umowy', [
    `Przyjęliśmy Twoje oświadczenie o odstąpieniu od umowy ${date(now)}.`,
    `Zamówienie: ${order.id}, plan PRO na ${order.days} dni.`,
    `Zwracamy ${zl(order.amount)} tą samą metodą płatności, najpóźniej w ciągu 14 dni.`,
  ]).catch((e) => console.error('mail', e));
  return json({ ok: true });
}
