import { Component, inject, signal } from '@angular/core';
import { SyncService } from '../../core/services/sync.service';

@Component({
  selector: 'app-sync',
  host: { class: 'block' },
  template: `
    <section class="panel" aria-labelledby="sync">
      <h2 id="sync" class="text-lg">Postęp na wszystkich urządzeniach</h2>
      @if (sync.enabled()) {
        <p class="text-muted mt-1" role="status">
          @switch (sync.state()) {
            @case ('saving') {
              Zapisuję…
            }
            @case ('error') {
              Nie udało się zapisać. Spróbujemy znowu przy następnej nauce.
            }
            @default {
              Postęp zapisuje się na Twoim koncie. Zaloguj się na drugim urządzeniu, żeby uczyć się
              dalej.
            }
          }
        </p>
        <button type="button" class="btn mt-4" [disabled]="busy()" (click)="toggle(false)">
          Wyłącz i usuń z konta
        </button>
      } @else {
        <p class="text-muted mt-1">
          Zapisz na koncie powtórki, dni nauki i datę testu. Odpowiedzi na pytania o Ciebie, raporty
          i etapy rekrutacji zostają tylko w tej przeglądarce.
        </p>
        <button
          type="button"
          class="btn btn-primary mt-4"
          [disabled]="busy()"
          (click)="toggle(true)"
        >
          Zapisuj postęp na koncie
        </button>
      }
      @if (error(); as text) {
        <p role="alert" class="text-bad mt-3 text-sm">{{ text }}</p>
      }
    </section>
  `,
})
export class SyncComponent {
  protected readonly sync = inject(SyncService);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.sync.start();
  }

  protected async toggle(on: boolean): Promise<void> {
    this.busy.set(true);
    this.error.set(await (on ? this.sync.enable() : this.sync.disable()));
    this.busy.set(false);
  }
}
