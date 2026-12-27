import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storage = inject(StorageService);
  private readonly document = inject(DOCUMENT);
  private readonly root = this.document.documentElement;
  /** Klasę startową ustawia skrypt w index.html, zanim strona się narysuje. */
  readonly dark = signal(this.root.classList.contains('dark'));

  constructor() {
    effect(() => {
      this.root.classList.toggle('dark', this.dark());
      // Kolor paska przeglądarki w telefonie.
      this.document
        .querySelector('meta[name=theme-color]')
        ?.setAttribute('content', this.dark() ? '#132035' : '#ffffff');
    });
  }

  toggle(): void {
    this.dark.update((d) => !d);
    this.storage.write('theme', this.dark() ? 'dark' : 'light');
  }
}
