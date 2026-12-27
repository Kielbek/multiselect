import { inject } from '@angular/core';
import { CanActivateFn, ResolveFn, Router, Routes } from '@angular/router';
import { Seo } from '../../core/services/seo.strategy';
import { ArticleComponent } from './article.component';
import { Article, SECTIONS, SectionKey, articleSeo, loadArticle } from './content';
import { GuideListComponent } from './guide-list.component';
import { UnitListComponent } from './unit-list.component';

const find = (key: SectionKey, slug: string | null) =>
  SECTIONS[key].items.find((a) => a.slug === slug);

const page = (key: SectionKey) => {
  const exists: CanActivateFn = (route) =>
    !!find(key, route.paramMap.get('slug')) || inject(Router).createUrlTree(['/404']);
  const article: ResolveFn<Article> = (route) =>
    loadArticle(find(key, route.paramMap.get('slug'))!);
  const seo: ResolveFn<Seo> = async (route) =>
    articleSeo(await loadArticle(find(key, route.paramMap.get('slug'))!), key);
  return {
    path: ':slug',
    canActivate: [exists],
    data: { section: key },
    resolve: { article, seo },
    component: ArticleComponent,
  };
};

const list = (key: SectionKey, title: string, description: string): { seo: Seo } => ({
  seo: { title, description, trail: [{ name: SECTIONS[key].name, path: SECTIONS[key].path }] },
});

export const GUIDE_ROUTES: Routes = [
  {
    path: '',
    component: GuideListComponent,
    data: list(
      'poradniki',
      'Poradniki dla kandydatów do Policji',
      'Rekrutacja krok po kroku, test psychologiczny, sprawność, test wiedzy i zarobki. Każda informacja ma podane źródło.',
    ),
  },
  page('poradniki'),
];

export const UNIT_ROUTES: Routes = [
  {
    path: '',
    component: UnitListComponent,
    data: list(
      'jednostki',
      'CBZC, CBŚP, BOA, Straż Graniczna: jak się dostać',
      'Porównanie rekrutacji do CBZC, CBŚP, BSWP, BOA i Straży Granicznej: kto może się zgłosić i czym różnią się testy.',
    ),
  },
  page('jednostki'),
];
