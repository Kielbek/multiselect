import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { Feature } from '../../../core/models/question.model';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../../core/services/account.service';
import { PRO_BENEFITS } from '../../ui/format';
import { PaywallService } from '../../../core/services/paywall.service';
import { DEMO_MINUTES, PlanService } from '../../../core/services/plan.service';

const COPY: Partial<Record<Feature, { title: string; text: string }>> = {
  fullBank: {
    title: 'Cała baza pytań jest w planie PRO',
    text: 'Wybierasz kategorie i tematy, tryb i długość treningu, a sesja korzysta ze wszystkich pytań.',
  },
  knowledgeExam: {
    title: 'Próbny test wiedzy jest w planie PRO',
    text: '40 losowych pytań w 40 minut, jak w naborze. Po teście zobaczysz punkty i wyniki z każdego tematu.',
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
  imports: [RouterLink],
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

        <div class="mt-5 flex flex-col gap-2">
          @if (account.price(); as price) {
            <p class="text-lg font-semibold">{{ price }} raz, bez limitu czasu</p>
            <a routerLink="/konto" class="btn btn-primary" (click)="dialog.close()">Kup PRO</a>
          } @else {
            <p class="bg-sunken text-muted rounded-md p-3 text-sm">
              Zakup nie jest jeszcze dostępny.
            </p>
          }
          @if (plan.demoAvailable()) {
            <button type="button" class="btn" (click)="startDemo()">
              Wypróbuj funkcje PRO przez {{ demoMinutes }} minut
            </button>
            <p class="text-muted mb-2 text-sm">Demo działa na darmowych pytaniach.</p>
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
  protected readonly account = inject(AccountService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly copy = computed(
    () => COPY[this.paywall.feature() ?? 'fullBank'] ?? COPY.fullBank!,
  );
  protected readonly benefits = PRO_BENEFITS;
  protected readonly demoMinutes = DEMO_MINUTES;

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.paywall.feature() && !el.open) {
        void this.account.ensure();
        el.showModal();
      } else if (!this.paywall.feature() && el.open) el.close();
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
