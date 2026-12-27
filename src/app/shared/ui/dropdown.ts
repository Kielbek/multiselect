import {
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';

let ids = 0;

/** Wspólna obsługa okienka pod polem: otwieranie, pozycja i zamykanie. */
@Directive()
export abstract class Dropdown {
  protected readonly id = `pole-${++ids}`;
  protected readonly open = signal(false);
  protected readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  protected readonly pop = viewChild<ElementRef<HTMLElement>>('pop');
  private readonly injector = inject(Injector);
  private listeners: AbortController | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.listeners?.abort());
  }

  protected toggle(): void {
    if (this.open()) this.close();
    else this.show();
  }

  protected show(): void {
    if (this.open()) return;
    this.open.set(true);
    afterNextRender(
      () => {
        const pop = this.pop()?.nativeElement;
        if (!pop) return;
        // Warstwa nad stroną, więc panele z ukrytym nadmiarem nie ucinają okienka.
        pop.showPopover?.();
        this.place(pop);
        this.listen(pop);
        this.opened(pop);
      },
      { injector: this.injector },
    );
  }

  protected close(refocus = false): void {
    this.listeners?.abort();
    this.open.set(false);
    if (refocus) this.trigger().nativeElement.focus({ preventScroll: true });
  }

  protected opened(_pop: HTMLElement): void {
    // Uzupełniają klasy pochodne.
  }

  private place(pop: HTMLElement): void {
    const gap = 6;
    const edge = 8;
    const box = this.trigger().nativeElement.getBoundingClientRect();
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    pop.style.minWidth = `${Math.min(box.width, width - 2 * edge)}px`;
    const below = height - box.bottom - gap - edge;
    const above = box.top - gap - edge;
    const up = pop.offsetHeight > below && above > below;
    // Lista się przewija, ale kalendarz ma być widoczny cały, nawet gdy przykryje pole.
    const whole = pop.getAttribute('role') === 'dialog';
    const room = whole ? height - 2 * edge : Math.max(up ? above : below, 160);
    pop.style.maxHeight = `${room}px`;
    const left = Math.max(edge, Math.min(box.left, width - pop.offsetWidth - edge));
    const top = up ? box.top - gap - pop.offsetHeight : box.bottom + gap;
    pop.style.left = `${left}px`;
    pop.style.top = `${Math.max(edge, Math.min(top, height - pop.offsetHeight - edge))}px`;
  }

  private listen(pop: HTMLElement): void {
    this.listeners = new AbortController();
    const { signal } = this.listeners;
    const outside = (target: EventTarget | null) =>
      target instanceof Node &&
      !pop.contains(target) &&
      !this.trigger().nativeElement.contains(target);
    const leave = (e: Event) => outside(e.target) && this.close();
    document.addEventListener('pointerdown', leave, { signal, capture: true });
    document.addEventListener('focusin', leave, { signal });
    document.addEventListener('scroll', leave, { signal, capture: true, passive: true });
    window.addEventListener('resize', () => this.close(), { signal });
  }
}
