/** Regulamin i polityka prywatności. Z tego samego tekstu korzysta strona i mail po zakupie. */
export interface LegalDoc {
  title: string;
  lead: string;
  sections: LegalSection[];
}
export interface LegalSection {
  id: string;
  title: string;
  /** Napis to akapit, tablica to lista, a `rows` to pary: nazwa i opis. Linki: [tekst](/adres). */
  blocks: LegalBlock[];
}
export type LegalBlock = string | string[] | { rows: [string, string][] };

/** Data tekstu. Zmień ją razem z treścią regulaminu albo polityki. */
export const LEGAL_DATE = '27 grudnia 2026 r.';

const LINK = /\[([^\]]+)\]\((\/[^)]*)\)/;

/** Dzieli tekst na zwykłe fragmenty i linki. */
export function inline(text: string): { text: string; path?: string }[] {
  const parts = text.split(new RegExp(LINK, 'g'));
  const out: { text: string; path?: string }[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push({ text: parts[i] });
    if (i + 1 < parts.length) out.push({ text: parts[i + 1], path: parts[i + 2] });
  }
  return out;
}

/** Wersja do maila: sam tekst z pełnymi adresami. */
export function plainText(doc: LegalDoc, site: string): string[] {
  const flat = (text: string) =>
    inline(text)
      .map((p) => (p.path ? `${p.text} (${site}${p.path})` : p.text))
      .join('');
  return [
    doc.title.toUpperCase(),
    `Obowiązuje od ${LEGAL_DATE}`,
    '',
    flat(doc.lead),
    ...doc.sections.flatMap((s, i) => [
      '',
      `${i + 1}. ${s.title}`,
      ...s.blocks.flatMap((b) =>
        typeof b === 'string'
          ? [flat(b)]
          : Array.isArray(b)
            ? b.map((item) => `- ${flat(item)}`)
            : b.rows.filter(([, text]) => text).map(([name, text]) => `- ${name}: ${flat(text)}`),
      ),
    ]),
  ];
}
