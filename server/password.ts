import { ApiError } from './env';

export const MIN_PASSWORD = 10;
const MAX_PASSWORD = 128;
/** Workers pozwala na 100 000 iteracji w jednym wywołaniu, więc trzy kolejne dają 300 000. */
const ITERATIONS = 100_000;
const ROUNDS = 3;

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (text: string) =>
  Uint8Array.from(text.match(/../g) ?? [], (pair) => parseInt(pair, 16));

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  let out = new TextEncoder().encode(password.normalize('NFKC')) as Uint8Array<ArrayBuffer>;
  for (let i = 0; i < ROUNDS; i++) {
    const key = await crypto.subtle.importKey('raw', out, 'PBKDF2', false, ['deriveBits']);
    const params = { name: 'PBKDF2', hash: 'SHA-512', salt, iterations: ITERATIONS };
    out = new Uint8Array(await crypto.subtle.deriveBits(params, key, 512));
  }
  return out;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `v1$${hex(salt)}$${hex(await derive(password, salt))}`;
}

/** Bez zapisanego hasła liczy tak samo długo, żeby czas odpowiedzi nie zdradzał, czy konto istnieje. */
export async function checkPassword(password: string, saved: string | null): Promise<boolean> {
  const [, salt, hash] = (saved ?? `v1$${'0'.repeat(32)}$${'0'.repeat(128)}`).split('$');
  const [a, b] = [await derive(password, unhex(salt)), unhex(hash)];
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return saved !== null && diff === 0;
}

const COMMON =
  /^(.)\1*$|^(0?123456789\d*|qwertyuiop.*|(haslo|hasło|password|policja|qwerty)[\d!.]*)$/i;

/** Zwraca hasło albo komunikat. Długość chroni lepiej niż wymóg znaków specjalnych. */
export function validPassword(value: unknown): string {
  const password = typeof value === 'string' ? value : '';
  if (password.length < MIN_PASSWORD)
    throw new ApiError(400, `Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`);
  if (password.length > MAX_PASSWORD)
    throw new ApiError(400, `Hasło może mieć najwyżej ${MAX_PASSWORD} znaków.`);
  if (COMMON.test(password))
    throw new ApiError(400, 'To hasło jest zbyt łatwe do odgadnięcia. Wybierz inne.');
  return password;
}
