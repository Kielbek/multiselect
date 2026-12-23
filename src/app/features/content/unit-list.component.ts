import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UNITS } from './content';

@Component({
  selector: 'app-unit-list',
  imports: [RouterLink],
  template: `
    <div class="page">
      <h1 class="text-3xl sm:text-4xl">Jednostki i formacje</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Do jednych zgłosisz się od razu, do innych dopiero po kilku latach w Policji.
      </p>
      <ul class="border-ink mt-8 border-t-2">
        @for (u of units; track u.path) {
          <li class="border-line grid gap-x-8 gap-y-2 border-b py-5 md:grid-cols-[12rem_1fr_1fr]">
            <h2 class="text-lg">
              <a [routerLink]="u.path" class="text-accent underline">{{ u.short }}</a>
            </h2>
            <p><span class="text-muted block text-sm">Kto może się zgłosić</span>{{ u.who }}</p>
            <p><span class="text-muted block text-sm">Co wyróżnia nabór</span>{{ u.difference }}</p>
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
