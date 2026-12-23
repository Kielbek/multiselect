import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon.component';
import { UNITS } from './content';

@Component({
  selector: 'app-unit-list',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page">
      <h1 class="text-3xl sm:text-4xl">Jednostki i formacje</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Do jednych zgłosisz się od razu, do innych dopiero po kilku latach w Policji.
      </p>
      <ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (u of units; track u.path) {
          <li>
            <a [routerLink]="u.path" class="card-link group">
              <h2 class="text-lg">{{ u.short }}</h2>
              <p class="mt-3">
                <span class="text-muted block text-sm">Kto może się zgłosić</span>{{ u.who }}
              </p>
              <p class="mt-3">
                <span class="text-muted block text-sm">Co wyróżnia nabór</span>{{ u.difference }}
              </p>
              <span class="text-accent mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium"
                >Zobacz szczegóły
                <app-icon
                  class="size-4 transition-transform group-hover:translate-x-0.5"
                  name="arrow"
              /></span>
            </a>
          </li>
        }
      </ul>
      <p class="mt-8">
        Pierwszy raz w rekrutacji? Zacznij od poradnika
        <a routerLink="/poradniki/jak-dostac-sie-do-policji" class="text-accent underline"
          >Jak dostać się do Policji krok po kroku</a
        >.
      </p>
    </div>
  `,
})
export class UnitListComponent {
  protected readonly units = UNITS;
}
