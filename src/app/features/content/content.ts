import raw from '../../../content/content.json';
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
  | { k: 'p' | 'note'; text: Inline[] }
  | { k: 'ul' | 'ol'; items: Inline[][] }
  | { k: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { k: 'question'; q: Question };

export interface Article {
  slug: string;
  path: string;
  title: string;
  description: string;
  updated: string;
  minutes: number;
  cta?: keyof typeof FREE_PRESETS;
  /** Tylko jednostki. */
  short?: string;
  who?: string;
  difference?: string;
  blocks: Block[];
  sources: { name: string; url: string }[];
}

const data = raw as unknown as {
  guides: Article[];
  units: Article[];
  demo: Question;
  stats: Record<'all' | 'free' | 'figural' | 'figuralFree', number>;
};
export const GUIDES = data.guides;
export const UNITS = data.units;
export const STATS = data.stats;
export const DEMO = data.demo;

export const SECTIONS = {
  poradniki: { name: 'Poradniki', path: '/poradniki', items: GUIDES },
  jednostki: { name: 'Jednostki', path: '/jednostki', items: UNITS },
} as const;
export type SectionKey = keyof typeof SECTIONS;

export function articleSeo(a: Article, section: SectionKey): Seo {
  const { name, path } = SECTIONS[section];
  return {
    title: a.title,
    description: a.description,
    updated: a.updated,
    trail: [
      { name, path },
      { name: a.short ?? a.title, path: a.path },
    ],
  };
}
