import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Inline } from './content';

@Component({
  selector: 'app-rich',
  imports: [RouterLink],
  // Bez odstępów między znacznikami: spacje pochodzą wyłącznie z treści.
  template: `@for (n of nodes(); track $index) {
    @if (n.ref) {
      <!-- Łącznik słów: przypis nie spada sam do nowego wiersza. -->
      <sup
        >&#8288;<a
          class="text-accent px-0.5 no-underline hover:underline"
          [routerLink]="[]"
          [fragment]="'zrodlo-' + n.ref"
          [attr.aria-label]="'Źródło ' + n.ref"
          >[{{ n.ref }}]</a
        ></sup
      >
    } @else if (n.href) {
      <a class="text-accent underline" [routerLink]="n.href">{{ n.t }}</a>
    } @else if (n.b) {
      <strong>{{ n.t }}</strong>
    } @else {
      <span>{{ n.t }}</span>
    }
  }`,
})
export class RichTextComponent {
  readonly nodes = input.required<Inline[]>();
}
