import raw from '../../../content/gen/index.json';
import { BODIES } from '../../../content/gen/bodies';
import { Scene } from '../../shared/ui/scene.component';
import { Seo } from '../../core/services/seo.strategy';
import { Question } from '../../core/models/question.model';
import { FREE_PRESETS } from '../../core/services/test-engine.service';

export interface Inline {
  t: string;
  b?: boolean;
  href?: string;
  ref?: number;
}
export type Block =
  | { k: 'h2'; text: string; id: string }
  | { k: 'h3'; text: string }
  | { k: 'art'; name: Scene; alt: string }
  | { k: 'p' | 'note'; text: Inline[] }
  | { k: 'ul' | 'ol'; items: Inline[][] }
  | { k: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { k: 'question'; q: Question }
  | { k: 'questions'; items: AnsweredQuestion[] };

/** Darmowe pytanie z testu wiedzy razem z odpowiedzią w treści strony. */
export interface AnsweredQuestion {
  text: string;
  options: string[];
  correct: number;
  why: string;
}

export type Topic = 'nabor' | 'miasta' | 'testy' | 'kariera' | 'sluzba';
/** Dane do list i linków. Treść wczytuje dopiero otwarta strona. */
export interface ArticleInfo {
  slug: string;
  path: string;
  title: string;
  description: string;
  /** Dzień pierwszej publikacji i ostatniego sprawdzenia ze źródłami. */
  published: string;
  updated: string;
  minutes: number;
  /** Rysunek na liście i pod tytułem. */
  art: Scene;
  cta?: keyof typeof FREE_PRESETS;
  /** Tylko poradniki. */
  topic?: Topic;
  /** Tylko jednostki. */
  short?: string;
  who?: string;
  difference?: string;
}
export interface Article extends ArticleInfo {
  blocks: Block[];
  sources: { name: string; url: string }[];
}

const data = raw as unknown as {
  guides: ArticleInfo[];
  units: ArticleInfo[];
  demo: Question;
};
export const GUIDES = data.guides;
/** Poradniki w działach, w kolejności wyświetlania. */
export const TOPICS = (
  [
    ['nabor', 'Rekrutacja'],
    ['miasta', 'Nabór w miastach'],
    ['testy', 'Testy i nauka'],
    ['kariera', 'Kariera w Policji'],
    ['sluzba', 'Służba'],
  ] as const
).map(([id, name]) => ({ id, name, items: GUIDES.filter((g) => g.topic === id) }));
export const UNITS = data.units;
export const DEMO = data.demo;

export const SECTIONS = {
  poradniki: { name: 'Poradniki', path: '/poradniki', items: GUIDES },
  jednostki: { name: 'Jednostki', path: '/jednostki', items: UNITS },
} as const;
export type SectionKey = keyof typeof SECTIONS;

export async function loadArticle(info: ArticleInfo): Promise<Article> {
  const body = (await BODIES[info.path]()).default as Pick<Article, 'blocks' | 'sources'>;
  return { ...info, blocks: body.blocks, sources: body.sources };
}

export function articleSeo(a: Article, section: SectionKey): Seo {
  const { name, path } = SECTIONS[section];
  return {
    title: a.title,
    description: a.description,
    published: a.published,
    updated: a.updated,
    citations: a.sources.map((s) => s.url),
    image: `/og/${a.slug}.png`,
    trail: [
      { name, path },
      { name: a.short ?? a.title, path: a.path },
    ],
  };
}
