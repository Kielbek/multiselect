import { Injectable, effect, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storage = inject(StorageService);
  /** Klasę startową ustawia skrypt w index.html, zanim strona się narysuje. */
  readonly dark = signal(document.documentElement.classList.contains('dark'));

  constructor() {
    effect(() => document.documentElement.classList.toggle('dark', this.dark()));
  }

  toggle(): void {
    this.dark.update((d) => !d);
    this.storage.write('theme', this.dark() ? 'dark' : 'light');
  }
}
