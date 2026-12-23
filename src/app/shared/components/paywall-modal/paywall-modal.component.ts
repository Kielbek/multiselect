import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { Feature } from '../../../core/models/question.model';
import { BillingService } from '../../../core/services/billing.service';
import { PaywallService } from '../../../core/services/paywall.service';
import { PlanService } from '../../../core/services/plan.service';

const COPY: Partial<Record<Feature, { title: string; text: string }>> = {
  fullBank: {
    title: 'Cała baza pytań jest w planie PRO',
    text: 'Wybierasz kategorie, tryb i długość treningu, a sesja korzysta ze wszystkich pytań.',
  },
  examSimulation: {
    title: 'Pełna symulacja jest w planie PRO',
    text: 'Długi test na czas, bez cofania i bez podpowiedzi.',
  },
  fullReport: {
    title: 'Pełny raport jest w planie PRO',
    text: 'Zobaczysz wszystkie pary kontrolne, profil odpowiedzi i listę błędów z wyjaśnieniami.',
  },
  mistakeReview: {
    title: 'Powtórki są w planie PRO',
    text: 'Ułożysz sesję z błędów, sprzecznych par i pytań oznaczonych „Do powtórki”.',
  },
  export: {
    title: 'Eksport jest w planie PRO',
    text: 'Zapiszesz raport do pliku JSON albo go wydrukujesz.',
  },
  interviewPrep: {
    title: 'Przygotowanie do rozmowy jest w planie PRO',
    text: 'Lista tematów do przemyślenia połączona z Twoimi ostatnimi sprzecznościami.',
  },
};

@Component({
  selector: 'app-paywall-modal',
  template: `
    <dialog
      #dialog
      aria-labelledby="paywall-title"
      class="bg-surface text-ink border-line m-auto w-[min(30rem,calc(100vw-2rem))] rounded-lg border p-0 backdrop:bg-black/50"
      (close)="paywall.close()"
      (click)="onBackdrop($event)"
    >
      <div class="p-6">
        <h2 id="paywall-title" class="text-xl">{{ copy().title }}</h2>
        <p class="text-muted mt-2">{{ copy().text }}</p>
        <ul class="border-line mt-5 space-y-2 border-t pt-4 text-sm">
          @for (item of benefits; track item) {
            <li class="flex gap-2">
              <span class="text-accent" aria-hidden="true">✓</span>{{ item }}
            </li>
          }
        </ul>

        @if (billing.priceLabel) {
          <p class="mt-5 text-lg font-semibold">{{ billing.priceLabel }}</p>
        }
        @if (billing.error(); as error) {
          <p role="alert" class="bg-bad-soft text-bad mt-4 rounded-md p-3 text-sm">{{ error }}</p>
        }
        <div class="mt-5 flex flex-col gap-2">
          @if (billing.configured) {
            <button
              type="button"
              class="btn btn-primary"
              [disabled]="billing.busy()"
              (click)="billing.startCheckout()"
            >
              {{ billing.busy() ? 'Otwieram płatność…' : 'Przejdź do płatności' }}
            </button>
          } @else {
            <p class="bg-sunken text-muted rounded-md p-3 text-sm">
              Zakup nie jest jeszcze dostępny.
            </p>
          }
          @if (plan.demoAvailable) {
            <button
              type="button"
              class="btn"
              [class.btn-primary]="!billing.configured"
              (click)="startDemo()"
            >
              Włącz demo PRO na {{ plan.demoMinutes }} minut
            </button>
          }
          <button type="button" class="btn" (click)="dialog.close()">Zostań przy FREE</button>
        </div>
      </div>
    </dialog>
  `,
})
export class PaywallModalComponent {
  protected readonly paywall = inject(PaywallService);
  protected readonly plan = inject(PlanService);
  protected readonly billing = inject(BillingService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly copy = computed(
    () => COPY[this.paywall.feature() ?? 'fullBank'] ?? COPY.fullBank!,
  );
  protected readonly benefits = [
    'Cała baza pytań i własne ustawienia treningu',
    'Symulacje na czas bez cofania',
    'Pełny raport par kontrolnych i powtórki błędów',
    'Eksport raportu i przygotowanie do rozmowy',
  ];

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.paywall.feature() && !el.open) el.showModal();
      else if (!this.paywall.feature() && el.open) el.close();
    });
  }

  protected startDemo(): void {
    this.plan.startDemo();
    this.paywall.close();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.paywall.close();
  }
}
