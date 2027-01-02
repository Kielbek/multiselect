import { Component, computed, effect, inject, viewChild } from '@angular/core';
import { Feature } from '../../../core/models/question.model';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../../core/services/account.service';
import { SheetDirective } from '../../ui/sheet.directive';
import { PRO_BENEFITS } from '../../ui/format';
import { PaywallService } from '../../../core/services/paywall.service';
import { DEMO_MINUTES, PlanService } from '../../../core/services/plan.service';

const COPY: Partial<Record<Feature, { title: string; text: string }>> = {
  fullBank: {
    title: 'Cała baza pytań jest w planie PRO',
    text: 'Wybierasz kategorie i tematy, tryb i długość treningu, a sesja korzysta ze wszystkich pytań.',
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
    title: 'Próbna rozmowa jest w planie PRO',
    text: 'Przećwiczysz pytania z dopytaniami i ocenisz się w 15 kryteriach z urzędowego arkusza. Dostaniesz też listę tematów na rozmowę z psychologiem.',
  },
};

@Component({
  selector: 'app-paywall-modal',
  imports: [RouterLink, SheetDirective],
  template: `
    <dialog
      #dialog="sheet"
      appSheet="phone"
      aria-labelledby="paywall-title"
      class="modal"
      (close)="paywall.close()"
    >
      <span class="sheet-handle" aria-hidden="true"></span>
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
          <button type="button" class="btn" (click)="dialog.close()">Zostań przy darmowym</button>
        </div>
      </div>
    </dialog>
  `,
})
export class PaywallModalComponent {
  protected readonly paywall = inject(PaywallService);
  protected readonly plan = inject(PlanService);
  protected readonly account = inject(AccountService);
  private readonly dialog = viewChild.required(SheetDirective);

  protected readonly copy = computed(
    () => COPY[this.paywall.feature() ?? 'fullBank'] ?? COPY.fullBank!,
  );
  protected readonly benefits = PRO_BENEFITS;
  protected readonly demoMinutes = DEMO_MINUTES;

  constructor() {
    effect(() => {
      if (this.paywall.feature()) {
        void this.account.ensure();
        this.dialog().open();
      } else this.dialog().close();
    });
  }

  protected startDemo(): void {
    this.plan.startDemo();
    this.paywall.close();
  }
}
