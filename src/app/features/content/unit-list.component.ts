import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UNITS } from './content';

@Component({
  selector: 'app-unit-list',
  imports: [RouterLink],
  template: `
    <div class="page">
      <h1 class="text-4xl leading-none sm:text-6xl">Jednostki i formacje</h1>
      <p class="text-muted mt-3 max-w-2xl text-lg">
        Do jednych zgłosisz się od razu, do innych dopiero po kilku latach w Policji.
      </p>
      <table class="stack mt-8 w-full text-left">
        <thead class="text-muted text-sm">
          <tr class="border-line border-b">
            <th scope="col" class="w-1/5 py-3 pr-6 font-medium">Jednostka</th>
            <th scope="col" class="w-2/5 pr-6 font-medium">Kto może się zgłosić</th>
            <th scope="col" class="font-medium">Co wyróżnia nabór</th>
          </tr>
        </thead>
        <tbody class="divide-line divide-y">
          @for (u of units; track u.path) {
            <tr>
              <th scope="row" class="py-4 pr-6 align-top">
                <a
                  [routerLink]="u.path"
                  class="text-accent text-xl font-bold underline [font-stretch:84%]"
                  >{{ u.short }}</a
                >
              </th>
              <td class="py-4 pr-6 align-top" data-l="Kto">{{ u.who }}</td>
              <td class="py-4 align-top" data-l="Nabór">{{ u.difference }}</td>
            </tr>
          }
        </tbody>
      </table>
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
