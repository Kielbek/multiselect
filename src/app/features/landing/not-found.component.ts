import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <div class="page py-10 sm:py-16">
      <app-empty art="signpost" class="panel">
        <h1 class="text-3xl">Nie ma takiej strony</h1>
        <p class="text-muted mt-3">Adres mógł się zmienić albo jest w nim literówka.</p>
        <div class="mt-6 flex flex-wrap gap-3 max-sm:justify-center">
          <a routerLink="/poradniki" class="btn btn-primary">Zobacz poradniki</a>
          <a routerLink="/pulpit" class="btn">Otwórz trening</a>
        </div>
      </app-empty>
    </div>
  `,
})
export class NotFoundComponent {}
