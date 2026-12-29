import { OWNER_MISSING, OWNER_SLOTS, Owner } from '../src/app/core/config/owner';
import { Env } from './env';

const clean = (value?: string) => (value ?? '').replace(/\s+/g, ' ').trim();

/** Dane z `.env`. Wartość `null`, dopóki brakuje nazwy albo poprawnego e-maila. */
export function owner(env: Env): Owner | null {
  const [operator, email, phone] = [env.OPERATOR, env.CONTACT_EMAIL, env.CONTACT_PHONE].map(clean);
  return operator && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)
    ? { operator, email, phone }
    : null;
}

/** Wpis z przykładu, a nie prawdziwy sprzedawca. */
export const isSample = (text: string): boolean =>
  /kowalsk/i.test(text) && /przyk[łl]adow/i.test(text);

const html = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Wstawia dane do gotowej strony. Bez nich strona pokazuje wersję „dane pojawią się wkrótce”. */
export function fillOwner(page: string, env: Env): string {
  const known = owner(env);
  const { phone, ...rest } = known ?? OWNER_MISSING;
  // Pusty tekst zniknąłby z HTML-a i Angular nie rozpoznałby strony. Ten wiersz i tak jest ukryty.
  const data = { ...rest, phone: phone || '–' };
  const slots: [string, string][] = [
    ['__DANE_JSON__', JSON.stringify(data).replace(/</g, '\\u003c')],
    ['__DANE_STAN__', known ? 'tak' : 'nie'],
    ['__DANE_JEST_TELEFON__', phone ? 'tak' : 'nie'],
    [OWNER_SLOTS.operator, html(data.operator)],
    [OWNER_SLOTS.email, html(data.email)],
    [OWNER_SLOTS.phone, html(data.phone)],
  ];
  return slots.reduce((text, [slot, value]) => text.replaceAll(slot, () => value), page);
}
