import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SceneComponent } from '../../shared/ui/scene.component';
import { TOPICS } from './content';

@Component({
  selector: 'app-guide-list',
  imports: [RouterLink, SceneComponent],
  template: `
    <div class="page">
      <h1 class="text-4xl leading-none sm:text-6xl">Poradniki dla kandydatów</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Każda informacja o naborze ma podane źródło, najczęściej stronę Policji.
      </p>
      <nav aria-label="Działy" class="mt-6 flex flex-wrap gap-2">
        @for (t of topics; track t.id) {
          <a routerLink="." [fragment]="t.id" class="btn">{{ t.name }}</a>
        }
      </nav>
      @for (t of topics; track t.id) {
        <h2 [id]="t.id" class="mt-10 scroll-mt-20 text-2xl">{{ t.name }}</h2>
        @if (t.id === 'miasta') {
          <a routerLink="/nabor-do-policji-wojewodztwa" class="btn btn-primary mt-3"
            >Wybierz na mapie</a
          >
        }
        @if (t.id === 'kariera') {
          <a routerLink="/quiz-stanowiska-w-policji" class="btn btn-primary mt-3"
            >Sprawdź, co do Ciebie pasuje</a
          >
        }
        <ul class="border-line mt-4 border-t">
          @for (a of t.items; track a.path) {
            <li class="border-line border-b">
              <a
                [routerLink]="a.path"
                class="hover:bg-sunken grid grid-cols-[6rem_1fr] gap-x-5 gap-y-1 py-5 md:grid-cols-[8rem_5fr_6fr_4rem] md:gap-x-8 md:px-3"
              >
                <app-scene
                  class="h-18 overflow-hidden rounded-md max-md:row-span-2 md:h-24"
                  [name]="a.art"
                  [small]="true"
                />
                <h3 class="text-xl leading-tight">{{ a.title }}</h3>
                <p class="text-muted max-md:order-1 max-md:col-span-2 max-md:mt-2">
                  {{ a.description }}
                </p>
                <span class="text-muted text-sm md:pt-0.5 md:text-right">{{ a.minutes }} min</span>
              </a>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class GuideListComponent {
  protected readonly topics = TOPICS;
}
