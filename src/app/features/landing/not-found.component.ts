import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="page py-16">
      <h1 class="text-3xl">Nie ma takiej strony</h1>
      <p class="text-muted mt-3">Adres mógł się zmienić albo jest w nim literówka.</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <a routerLink="/poradniki" class="btn btn-primary">Zobacz poradniki</a>
        <a routerLink="/pulpit" class="btn">Otwórz trening</a>
      </div>
    </div>
  `,
})
export class NotFoundComponent {}
