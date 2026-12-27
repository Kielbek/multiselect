import { routes } from '../../app.routes';
import { inline, plainText } from './legal';
import { privacy } from './privacy';
import { terms } from './terms';

const owner = { operator: 'Test', email: 'a@b.pl', phone: '' };
const [TERMS, PRIVACY] = [terms(owner), privacy(owner)];

describe('regulamin i polityka prywatności', () => {
  it('dzieli tekst na fragmenty i linki', () => {
    expect(inline('A [b](/c) d')).toEqual([
      { text: 'A ' },
      { text: 'b', path: '/c' },
      { text: ' d' },
    ]);
    expect(inline('bez linku')).toEqual([{ text: 'bez linku' }]);
  });

  it.each([TERMS, PRIVACY])('$title: linki istnieją, a punkty się nie powtarzają', (doc) => {
    const text = JSON.stringify(doc);
    const links = [...text.matchAll(/\]\(\/([^)]+)\)/g)].map((m) => m[1]);
    const paths = routes.map((r) => r.path);
    expect(links.filter((l) => !paths.includes(l))).toEqual([]);
    const ids = doc.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('wersja do maila ma cały regulamin i pełne adresy', () => {
    const mail = plainText(TERMS, 'https://x.pl').join('\n');
    for (const s of TERMS.sections) expect(mail).toContain(s.title);
    expect(mail).toContain('cenniku (https://x.pl/cennik)');
    expect(mail).not.toContain('](');
    expect(mail).not.toContain('Telefon:');
  });

  it('numery punktów w treści zgadzają się z kolejnością', () => {
    const at = (n: number) => TERMS.sections[n - 1].id;
    expect([at(1), at(7), at(8), at(10)]).toEqual(['kto', 'odstapienie', 'reklamacje', 'zmiany']);
    expect(PRIVACY.sections[1].id).toBe('urzadzenie');
  });
});
