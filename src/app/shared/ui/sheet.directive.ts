import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';

export const isPhone = () => matchMedia('(width < 40rem)').matches;

/**
 * Okno wysuwane od dołu. Zamyka je dotknięcie tła, Esc i przeciągnięcie palcem w dół.
 * „phone” oznacza, że na większym ekranie okno ma swój zwykły wygląd.
 */
@Directive({
  selector: 'dialog[appSheet]',
  exportAs: 'sheet',
  host: {
    '(click)': '$event.target === el && close()',
    '(cancel)': 'cancel($event)',
    '(close)': 'reset()',
  },
})
export class SheetDirective {
  readonly appSheet = input<'always' | 'phone'>('always');
  protected readonly el = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private closing = false;

  constructor() {
    const listeners = new AbortController();
    inject(DestroyRef).onDestroy(() => listeners.abort());
    afterNextRender(() => this.drag(listeners.signal));
  }

  open(): void {
    this.reset();
    this.el.classList.toggle('sheet', this.appSheet() === 'always' || isPhone());
    if (!this.el.open) this.el.showModal();
  }

  /** Najpierw animacja, potem zamknięcie. Zdarzenie „close” przychodzi na końcu. */
  close(): void {
    if (!this.el.open || this.closing) return;
    this.closing = true;
    this.el.classList.add('closing');
    const running = this.el.getAnimations().map((a) => a.finished);
    void Promise.allSettled(running).then(() => {
      // W trakcie animacji okno mogło zostać otwarte ponownie.
      if (this.closing) this.el.close();
    });
  }

  protected cancel(e: Event): void {
    if (e.target !== this.el) return;
    e.preventDefault();
    this.close();
  }

  protected reset(): void {
    this.closing = false;
    this.el.classList.remove('closing');
    this.el.style.translate = '';
  }

  private drag(signal: AbortSignal): void {
    const el = this.el;
    let start: Touch | null = null;
    let dragging = false;
    let last = { y: 0, t: 0, speed: 0 };

    el.addEventListener(
      'touchstart',
      (e) => {
        dragging = false;
        start = null;
        if (e.touches.length > 1 || this.closing || !el.classList.contains('sheet')) return;
        // Przewinięta lista najpierw wraca na górę. Za nagłówek można ciągnąć zawsze.
        const head = e.target instanceof Element && e.target.closest('.sheet-head');
        if (head || el.scrollTop <= 0) start = e.touches[0];
        last = { y: e.touches[0].clientY, t: e.timeStamp, speed: 0 };
      },
      { signal, passive: true },
    );
    el.addEventListener(
      'touchmove',
      (e) => {
        if (!start) return;
        const { clientX, clientY } = e.touches[0];
        const dy = clientY - start.clientY;
        if (!dragging) {
          const dx = Math.abs(clientX - start.clientX);
          if (Math.max(Math.abs(dy), dx) < 4) return;
          if (dy < dx || !e.cancelable) {
            start = null;
            return;
          }
          dragging = true;
          el.style.transition = 'none';
        }
        e.preventDefault();
        const dt = e.timeStamp - last.t;
        if (dt > 0) last = { y: clientY, t: e.timeStamp, speed: (clientY - last.y) / dt };
        el.style.translate = `0 ${Math.max(0, dy)}px`;
      },
      { signal, passive: false },
    );
    const end = (e: TouchEvent) => {
      if (!start || !dragging) return;
      const moved = last.y - start.clientY;
      start = null;
      dragging = false;
      el.style.transition = '';
      const flick = last.speed > 0.5 && e.timeStamp - last.t < 100;
      if (e.type === 'touchend' && (flick || moved > el.offsetHeight / 3)) this.close();
      else el.style.translate = '';
    };
    el.addEventListener('touchend', end, { signal });
    el.addEventListener('touchcancel', end, { signal });
  }
}
