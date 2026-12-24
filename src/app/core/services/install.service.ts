import { DOCUMENT, Injectable, inject, isDevMode, signal } from '@angular/core';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Instalacja na ekranie głównym, praca bez internetu i informacja o jego braku. */
@Injectable({ providedIn: 'root' })
export class InstallService {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly event = signal<InstallEvent | null>(null);
  private started = false;

  readonly offline = signal(this.window?.navigator?.onLine === false);
  /** 'button' instaluje od razu, 'ios' wymaga ręcznego dodania z menu Safari. */
  readonly mode = signal<'button' | 'ios' | null>(null);

  constructor() {
    const w = this.window;
    if (!w?.matchMedia || !w.navigator) return;
    w.addEventListener('online', () => this.offline.set(false));
    w.addEventListener('offline', () => this.offline.set(true));
    if (w.matchMedia('(display-mode: standalone)').matches) return;
    w.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.event.set(e as InstallEvent);
      this.mode.set('button');
    });
    w.addEventListener('appinstalled', () => this.mode.set(null));
    const nav = w.navigator as Navigator & { standalone?: boolean };
    if (nav.standalone === false) this.mode.set('ios');
  }

  /** Pliki offline pobieramy dopiero w treningu, nie osobom, które czytają jeden poradnik. */
  start(): void {
    const nav = this.window?.navigator;
    if (this.started || isDevMode() || !nav?.serviceWorker) return;
    this.started = true;
    nav.serviceWorker.register('/sw.js').catch((e) => console.warn('offline', e));
  }

  async install(): Promise<void> {
    const event = this.event();
    if (!event) return;
    this.event.set(null);
    this.mode.set(null);
    await event.prompt();
  }
}
