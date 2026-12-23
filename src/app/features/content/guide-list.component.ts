import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon.component';
import { GUIDES } from './content';

@Component({
  selector: 'app-guide-list',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page">
      <h1 class="text-3xl sm:text-4xl">Poradniki dla kandydatów</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Każda informacja o naborze ma podane źródło, najczęściej stronę Policji.
      </p>
      <ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (a of guides; track a.path) {
          <li>
            <a [routerLink]="a.path" class="card-link group">
              <h2 class="text-lg leading-snug">{{ a.title }}</h2>
              <p class="text-muted mt-2 text-sm leading-relaxed">{{ a.description }}</p>
              <span class="text-accent mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium"
                >Czytaj, {{ a.minutes }} min
                <app-icon
                  class="size-4 transition-transform group-hover:translate-x-0.5"
                  name="arrow"
              /></span>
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
