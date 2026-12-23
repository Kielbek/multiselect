import { Component, input } from '@angular/core';

@Component({
  selector: 'app-pro-badge',
  template: `
    <span class="tag bg-accent-soft text-accent">
      @if (locked()) {
        <svg
          viewBox="0 0 24 24"
          class="size-3"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          aria-hidden="true"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      }
      PRO
      @if (locked()) {
        <span class="sr-only">(zablokowane)</span>
      }
    </span>
  `,
})
export class ProBadgeComponent {
  readonly locked = input(false);
}
