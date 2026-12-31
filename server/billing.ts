import Stripe from 'stripe';
import { SITE } from '../src/app/core/config/site.config';
import { plainText } from '../src/app/core/legal/legal';
import { terms } from '../src/app/core/legal/terms';
import { requireUser } from './auth';
import { ApiError, DAY, Env, json } from './env';
import { notifyOperator, sendMail } from './mail';
import { isSample, owner } from './owner';

export const WITHDRAW_DAYS = 14;

interface Order {
  id: string;
  user_id: string | null;
  status: 'open' | 'paid' | 'withdrawn' | 'refunded';
  amount: number;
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

/** Bez prawdziwych danych sprzedawcy nie wolno sprzedawać, więc sprzedaż jest wtedy wyłączona. */
export function salesOpen(env: Env): boolean {
  const seller = owner(env);
  return !!(
    env.STRIPE_SECRET_KEY &&
    env.STRIPE_WEBHOOK_SECRET &&
    seller?.phone &&
    !isSample(seller.operator)
  );
}

export async function listOrders(env: Env, userId: string) {
  const { results } = await env.DB.prepare(
    `SELECT id, status, amount, paid_at FROM orders
     WHERE user_id = ? AND status <> 'open' ORDER BY paid_at DESC`,
  )
    .bind(userId)
    .all<Order>();
  return results.map((o) => ({
    id: o.id,
    status: o.status,
    amount: o.amount,
    paidAt: o.paid_at,
    withdrawUntil: o.status === 'paid' ? o.paid_at! + WITHDRAW_DAYS * DAY : null,
  }));
}

/** Kolory i nazwa jak na stronie. Ikonę Stripe pobiera z publicznego adresu. */
const checkoutLook = (env: Env): Partial<Stripe.Checkout.SessionCreateParams> => ({
  branding_settings: {
    display_name: SITE.name,
    icon: { type: 'url', url: `${env.SITE_URL}/icons/512.png` },
    font_family: 'inter',
    border_style: 'rounded',
    background_color: '#e8f0ff',
    button_color: '#1955ad',
  },
  custom_text: {
    submit: {
      message: `Dostęp włączy się po potwierdzeniu płatności. Masz ${WITHDRAW_DAYS} dni na odstąpienie od umowy.`,
    },
  },
});

export async function checkout(req: Request, env: Env, body: { terms?: unknown }) {
  if (!salesOpen(env)) throw new ApiError(503, 'Sprzedaż PRO jeszcze nie ruszyła.');
  const user = await requireUser(req, env);
  if (user.pro) throw new ApiError(409, 'Masz już plan PRO.');
  if (body.terms !== true) throw new ApiError(400, 'Zaakceptuj regulamin.');
  const id = crypto.randomUUID();
  const amount = Number(env.PRO_PRICE);
  await env.DB.prepare(
    `INSERT INTO orders (id, user_id, status, amount, created_at) VALUES (?, ?, 'open', ?, ?)`,
  )
    .bind(id, user.id, amount, Date.now())
    .run();
  try {
    const params: Stripe.Checkout.SessionCreateParams = {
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
            product_data: {
              name: 'Plan PRO bez limitu czasu',
              description:
                'Wszystkie pytania, pełna symulacja 400 pytań i przygotowanie do rozmowy. Płacisz raz.',
            },
          },
        },
      ],
      success_url: `${env.SITE_URL}/konto?platnosc=ok`,
      cancel_url: `${env.SITE_URL}/konto`,
    };
    const { sessions } = stripe(env).checkout;
    const session = await sessions
      .create({ ...params, ...checkoutLook(env) }, { idempotencyKey: id })
      .catch((e: unknown) => {
        if (!(e instanceof Stripe.errors.StripeInvalidRequestError)) throw e;
        // Wygląd nie może zablokować sprzedaży, np. gdy Stripe nie pobierze ikony.
        console.error('checkout: wygląd', e);
        return sessions.create(params, { idempotencyKey: `${id}-prosty` });
      });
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
  // Powtórzone zdarzenie niczego nie zmienia.
  if (!order) return;
  if (!order.user_id) {
    await notifyOperator(env, 'Płatność bez konta', [
      `Zamówienie ${order.id} opłacono po usunięciu konta. Zwróć płatność w Stripe.`,
    ]);
    return;
  }
  // Dwie otwarte płatności naraz: druga niczego nie daje, więc trzeba ją zwrócić.
  const { paid } = (await env.DB.prepare(
    `SELECT COUNT(*) AS paid FROM orders WHERE user_id = ? AND status = 'paid'`,
  )
    .bind(order.user_id)
    .first<{ paid: number }>())!;
  if (paid > 1)
    await notifyOperator(env, 'Podwójna płatność', [
      `Zamówienie ${order.id} opłacono, choć konto ma już plan PRO. Zwróć płatność w Stripe.`,
    ]);
  const user = await env.DB.prepare('SELECT email FROM users WHERE id = ?')
    .bind(order.user_id)
    .first<{ email: string }>();
  await sendMail(env, user!.email, 'Potwierdzenie zakupu planu PRO', [
    `Zamówienie: ${order.id}`,
    `Plan PRO bez limitu czasu, cena z podatkami ${zl(order.amount)}. Zapłacono ${date(paidAt)}.`,
    'Na Twoje żądanie dostęp włączył się od razu, przed końcem 14 dni na odstąpienie od umowy.',
    '',
    `Masz ${WITHDRAW_DAYS} dni na odstąpienie od umowy bez podania przyczyny.`,
    `Zrobisz to na stronie ${env.SITE_URL}/konto. Zwracamy całą kwotę.`,
    '',
    'Poniżej pełny regulamin z dnia zakupu. Zachowaj tę wiadomość.',
    '',
    // Sam link nie wystarcza, bo strona może się zmienić (art. 21 ustawy o prawach konsumenta).
    ...plainText(terms(owner(env)!), env.SITE_URL),
  ]).catch((e) => console.error('mail', e));
}

async function markRefunded(env: Env, paymentIntent: string): Promise<void> {
  await env.DB.prepare(`UPDATE orders SET status = 'refunded' WHERE payment_intent = ?`)
    .bind(paymentIntent)
    .run();
}

/**
 * Terminy z polityki prywatności. Porzucone zamówienie znika po 30 dniach, a zakup z usuniętego
 * konta 6 lat po końcu roku, w którym go opłacono.
 */
export async function cleanUp(env: Env, now: number): Promise<void> {
  const oldest = Date.UTC(new Date(now).getUTCFullYear() - 6, 0, 1);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_tokens WHERE created_at < ?').bind(now - DAY),
    env.DB.prepare('DELETE FROM login_attempts WHERE created_at < ?').bind(now - DAY),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare(`DELETE FROM orders WHERE status = 'open' AND created_at < ?`).bind(
      now - 30 * DAY,
    ),
    env.DB.prepare('DELETE FROM orders WHERE user_id IS NULL AND paid_at < ?').bind(oldest),
  ]);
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
    `Zamówienie: ${order.id}, plan PRO.`,
    `Zwracamy ${zl(order.amount)} tą samą metodą płatności, najpóźniej w ciągu 14 dni.`,
  ]).catch((e) => console.error('mail', e));
  return json({ ok: true });
}
