import content from '../../../content/content.json';
import { QUESTIONS, ROLES, parseAnswers, rank, reasons } from './quiz';

const flat = (v: unknown): string =>
  Array.isArray(v)
    ? v.map(flat).join(' ')
    : v && typeof v === 'object'
      ? Object.values(v).map(flat).join(' ')
      : String(v ?? '');
const guide = (slug: string) => content.guides.find((g) => g.slug === slug);

describe('quiz o stanowiskach', () => {
  it('każde stanowisko ma podobną szansę w całym zbiorze odpowiedzi', () => {
    const wins: Record<string, number> = {};
    const total = 4 ** QUESTIONS.length;
    for (let n = 0; n < total; n++) {
      const top = rank(QUESTIONS.map((_, i) => Math.floor(n / 4 ** i) % 4))[0].role.id;
      wins[top] = (wins[top] ?? 0) + 1;
    }
    for (const r of ROLES) {
      const share = (wins[r.id] ?? 0) / total;
      expect(share, `${r.id} ${share.toFixed(3)}`).toBeGreaterThan(0.1);
      expect(share, `${r.id} ${share.toFixed(3)}`).toBeLessThan(0.25);
    }
  });

  it('kto zawsze wybiera jedno stanowisko, ten je dostaje', () => {
    for (const r of ROLES) {
      const answers = QUESTIONS.map((q) => {
        const main = q.options.findIndex((o) => o.roles[0] === r.id);
        const side = q.options.findIndex((o) => o.roles[1] === r.id);
        return Math.max(0, main >= 0 ? main : side);
      });
      expect(rank(answers)[0].role.id).toBe(r.id);
      expect(reasons(answers, r.id).length).toBeGreaterThan(4);
    }
  });

  it('staż i szkolenie są takie jak w tabelach poradnika o stanowiskach', () => {
    const rows = (guide('stanowiska-w-policji')!.blocks as { rows?: unknown[][] }[])
      .flatMap((b) => b.rows ?? [])
      .map((r) => r.map((c) => flat(c).toLowerCase()));
    const names = {
      dzielnicowy: 'dzielnicowy',
      drogowka: 'kontroler ruchu drogowego',
      pies: 'przewodnik psa',
      kryminalny: 'detektyw',
      technik: 'technik kryminalistyki',
      prewencja: 'policjant',
    };
    for (const r of ROLES) {
      expect(guide(r.slug)?.art, r.slug).toBe(r.art);
      const years = rows.find(([a]) => a.includes(names[r.id]));
      expect(years?.[1], r.id).toContain(r.years);
      const training = rows.find(([a]) => a.includes(r.training));
      expect(training?.[1], r.id).toContain(names[r.id]);
    }
  });

  it('odrzuca uszkodzone odpowiedzi', () => {
    expect(parseAnswers('[0,1]')).toEqual([0, 1]);
    for (const bad of [
      null,
      '{',
      '[9]',
      '["a"]',
      JSON.stringify(Array(QUESTIONS.length + 1).fill(0)),
      '{"a":1}',
    ])
      expect(parseAnswers(bad)).toEqual([]);
  });
});
