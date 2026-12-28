import { mergeApplicationConfig } from '@angular/core';
import { RenderMode, ServerRoute, provideServerRendering, withRoutes } from '@angular/ssr';
import content from '../content/content.json';
import { appConfig } from './app.config';

/** Strony treści powstają jako gotowy HTML. Trening działa tylko w przeglądarce. */
const serverRoutes: ServerRoute[] = [
  ...[
    '',
    'testy',
    'poradniki',
    'jednostki',
    'cennik',
    'metodologia',
    'o-nas',
    'pomoc',
    'kontakt',
    'kalkulator-punktow-policja',
    'nabor-do-policji-wojewodztwa',
    'quiz-stanowiska-w-policji',
    'prywatnosc',
    'regulamin',
    '404',
  ].map((path): ServerRoute => ({ path, renderMode: RenderMode.Prerender })),
  {
    path: 'poradniki/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => content.guides.map(({ slug }) => ({ slug })),
  },
  {
    path: 'jednostki/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => content.units.map(({ slug }) => ({ slug })),
  },
  { path: '**', renderMode: RenderMode.Client },
];

export const serverConfig = mergeApplicationConfig(appConfig, {
  providers: [provideServerRendering(withRoutes(serverRoutes))],
});
