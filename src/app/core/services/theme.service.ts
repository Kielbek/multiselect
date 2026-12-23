import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storage = inject(StorageService);
  private readonly root = inject(DOCUMENT).documentElement;
  /** Klasę startową ustawia skrypt w index.html, zanim strona się narysuje. */
  readonly dark = signal(this.root.classList.contains('dark'));

  constructor() {
    effect(() => this.root.classList.toggle('dark', this.dark()));
  }

  toggle(): void {
    this.dark.update((d) => !d);
    this.storage.write('theme', this.dark() ? 'dark' : 'light');
  }
}
