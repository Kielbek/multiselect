import content from '../../../content/content.json';
import { COMMANDS, guidePath, ordered } from './commands';
import { REGION_PATHS } from './regions';

const flat = (v: unknown): string =>
  Array.isArray(v)
    ? v.map(flat).join(' ')
    : v && typeof v === 'object'
      ? Object.values(v).map(flat).join(' ')
      : String(v ?? '');
const clean = (s: string) => s.replace(/[\s\u00a0]+/g, ' ').toLowerCase();
const text = (slug: string) => {
  const guide = content.guides.find((g) => g.path === slug || g.slug === slug);
  return guide ? clean(flat(guide.blocks)) : '';
};

describe('wybór komendy', () => {
  it('ma 17 komend, a każde województwo na mapie ma swoją', () => {
    expect(COMMANDS).toHaveLength(17);
    const ids = COMMANDS.map((c) => c.id);
    expect(Object.keys(REGION_PATHS)).toHaveLength(16);
    expect(Object.keys(REGION_PATHS).filter((id) => !ids.includes(id))).toEqual([]);
  });

  it.each(COMMANDS.map((c) => [c.city, c] as const))(
    '%s: dane są takie jak w poradniku',
    (_, c) => {
      const guide = text(guidePath(c));
      const facts = [
        ...(c.id === 'bydgoszcz' ? ['nie w komendzie wojewódzkiej'] : c.place.split(', ')),
        ...c.hours.map(([, time]) => time),
        c.phone ?? '',
        c.email ?? '',
        `${c.housing} zł`,
      ];
      expect(facts.filter((f) => !guide.includes(clean(f)))).toEqual([]);
      if (c.points) {
        const { month, median, low } = c.points;
        const table = text('ile-punktow-do-policji').replace(/ \d+ (?=\d+ i )/g, ' ');
        expect(table).toMatch(
          new RegExp(`${c.city.toLowerCase()}, ${month}[^a-z]*${median} i ${low}`),
        );
      }
    },
  );

  it('układa po punktach i po dodatku', () => {
    expect(ordered('median')[0].id).toBe('gorzow');
    expect(
      ordered('median')
        .slice(-3)
        .every((c) => !c.points),
    ).toBe(true);
    expect(ordered('housing')[0].id).toBe('warszawa');
  });
});
