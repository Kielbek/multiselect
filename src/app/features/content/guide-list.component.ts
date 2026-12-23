import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GUIDES } from './content';

@Component({
  selector: 'app-guide-list',
  imports: [RouterLink],
  template: `
    <div class="page">
      <h1 class="text-4xl leading-none sm:text-6xl">Poradniki dla kandydatów</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Każda informacja o naborze ma podane źródło, najczęściej stronę Policji.
      </p>
      <ul class="border-line mt-8 border-t">
        @for (a of guides; track a.path) {
          <li class="border-line border-b">
            <a
              [routerLink]="a.path"
              class="hover:bg-sunken grid gap-x-10 gap-y-1 py-5 md:grid-cols-[5fr_6fr_4rem] md:px-3"
            >
              <h2 class="text-xl leading-tight">{{ a.title }}</h2>
              <p class="text-muted">{{ a.description }}</p>
              <span class="text-muted text-sm md:pt-0.5 md:text-right">{{ a.minutes }} min</span>
            </a>
          </li>
        }
      </ul>
    </div>
  `,
})
export class GuideListComponent {
  protected readonly guides = GUIDES;
}
