import { Injectable, signal } from '@angular/core';

const PREFIX = 'mst.';

/** localStorage z obsługą braku dostępu, uszkodzonych danych i pełnej pamięci. */
@Injectable({ providedIn: 'root' })
export class StorageService {
  /** true, gdy ostatni zapis się nie powiódł. */
  readonly failed = signal(false);

  read<T>(key: string, fallback: T, check: (v: unknown) => boolean = () => true): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) return fallback;
      const value: unknown = JSON.parse(raw);
      return check(value) ? (value as T) : fallback;
    } catch {
      return fallback;
    }
  }

  write(key: string, value: unknown): boolean {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      this.failed.set(false);
      return true;
    } catch {
      this.failed.set(true);
      return false;
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      /* brak dostępu do pamięci przeglądarki */
    }
  }
}
