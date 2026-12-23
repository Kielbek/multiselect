import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GUIDES } from './content';

@Component({
  selector: 'app-guide-list',
  imports: [RouterLink],
  template: `
    <div class="page">
      <h1 class="text-3xl sm:text-4xl">Poradniki dla kandydatów</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Każda informacja o naborze ma podane źródło, najczęściej stronę Policji.
      </p>
      <ul class="border-ink mt-8 grid border-t-2 md:grid-cols-2 md:gap-x-12">
        @for (a of guides; track a.path) {
          <li class="border-line border-b">
            <a [routerLink]="a.path" class="group block py-5">
              <h2 class="group-hover:text-accent text-lg group-hover:underline">{{ a.title }}</h2>
              <p class="text-muted mt-1">{{ a.description }}</p>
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
