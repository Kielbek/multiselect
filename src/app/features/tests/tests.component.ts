import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import STATS from '../../../content/stats.json';
import { PaywallService } from '../../core/services/paywall.service';
import { PlanService } from '../../core/services/plan.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { ProOfferComponent } from '../../shared/components/pro-offer.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { questionsLabel } from '../../shared/ui/format';
import { TopicsComponent } from '../dashboard/topics.component';
import { MainTestsComponent } from './main-tests.component';

interface Row {
  title: string;
  text: string;
  run: () => void;
}

const TOPICS_ROW = 'Jeden temat testu wiedzy';

/** Najpierw wszystko, co darmowe, a niżej w jednym miejscu to, co daje PRO. */
@Component({
  selector: 'app-tests',
  imports: [RouterLink, MainTestsComponent, IconComponent, ProOfferComponent, TopicsComponent],
  template: `
    <div class="page space-y-8">
      <header>
        <h1 class="text-3xl">Testy i ćwiczenia</h1>
        <p class="text-muted mt-2">Zacznij od dwóch próbnych testów. Są darmowe i bez konta.</p>
      </header>

      @if (launcher.message(); as message) {
        <p role="alert" class="bg-warn-soft text-warn rounded-md p-3 text-sm">{{ message }}</p>
      }

      <app-main-tests />

      <section aria-labelledby="short">
        <h2 id="short" class="text-2xl">Krótkie ćwiczenia</h2>
        <p class="text-muted mt-1">Też za darmo. Każde zajmie kilka minut.</p>
        <div class="mt-4 grid gap-5 lg:grid-cols-3">
          @for (g of free; track g.name) {
            <div class="panel py-2! sm:py-3!">
              <h3 class="text-muted pt-2 text-sm font-medium">{{ g.name }}</h3>
              <ul class="divide-line divide-y">
                @for (r of g.rows; track r.title) {
                  <li>
                    <button
                      type="button"
                      class="group flex min-h-16 w-full items-center gap-4 py-3 text-left"
                      (click)="r.run()"
                    >
                      <span class="mr-auto">
                        <span class="group-hover:text-accent block font-semibold">{{
                          r.title
                        }}</span>
                        <span class="text-muted block text-sm">{{ r.text }}</span>
                      </span>
                      <app-icon class="text-accent" name="arrow" />
                    </button>
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      </section>

      <app-pro-offer
        heading="Gdy darmowe zestawy to za mało"
        [text]="
          'Darmowy plan ma ' +
          questions(stats.free) +
          '. PRO otwiera całą bazę, ' +
          questions(stats.all) +
          ', i ćwiczenia, które przypominają prawdziwy nabór.'
        "
      >
        <ul class="grid gap-x-10 border-t border-white/20 md:grid-cols-2">
          @for (r of pro(); track r.title) {
            <li class="border-b border-white/20">
              <button
                type="button"
                class="group flex h-full min-h-18 w-full items-center gap-4 py-3 text-left"
                (click)="r.run()"
              >
                <span class="mr-auto">
                  <span class="block font-semibold group-hover:underline">{{ r.title }}</span>
                  <span class="block text-sm text-blue-100">{{ r.text }}</span>
                </span>
                @if (plan.isPro()) {
                  <app-icon class="text-blue-200" name="arrow" />
                } @else {
                  <span class="text-sm font-semibold text-blue-200">Zobacz</span>
                }
              </button>
            </li>
          }
        </ul>
      </app-pro-offer>

      @if (plan.isPro()) {
        <section class="panel" aria-label="Tematy testu wiedzy"><app-topics /></section>
      }

      <p class="text-muted max-w-3xl text-sm">
        To nasze własne zadania, ułożone tak, żeby przećwiczyć ten rodzaj testu. Oficjalne pytania
        MultiSelect nie są publiczne.
        <a routerLink="/poradniki/test-multiselect-policja" class="text-accent underline"
          >Jak wygląda prawdziwy test</a
        >
      </p>
    </div>
  `,
})
export class TestsComponent {
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly plan = inject(PlanService);
  private readonly paywall = inject(PaywallService);
  private readonly router = inject(Router);
  protected readonly stats = STATS;
  protected readonly questions = questionsLabel;

  protected readonly free: { name: string; rows: Row[] }[] = [
    {
      name: 'Test wiedzy',
      rows: [
        {
          title: '10 pytań bez zegara',
          text: 'Z wyjaśnieniem i przepisem po każdym.',
          run: () => this.launcher.free('mini-knowledge'),
        },
      ],
    },
    {
      name: 'MultiSelect',
      rows: [
        {
          title: 'Pytania o charakter',
          text: 'Jak test porównuje Twoje odpowiedzi.',
          run: () => this.launcher.free('pair-preview'),
        },
        {
          title: 'Zadania językowe',
          text: '10 zadań z wyjaśnieniem.',
          run: () => this.launcher.free('mini-verbal'),
        },
        {
          title: 'Zadania graficzne',
          text: 'Matryce, ciągi i obroty figur.',
          run: () => this.launcher.free('mini-figural'),
        },
      ],
    },
    {
      name: 'Pamięć i spostrzegawczość',
      rows: [
        {
          title: 'Pamięć zdarzeń',
          text: 'Czytasz opis, potem odpowiadasz z pamięci.',
          run: () => void this.router.navigate(['/trening-zdarzenia']),
        },
        {
          title: 'Trening wzrokowy',
          text: 'Układ pól, zdjęcia i obracanie sześcianu.',
          run: () => void this.router.navigate(['/trening-wzrokowy']),
        },
      ],
    },
  ];

  /** Po zakupie tematy mają własny panel z postępem, więc ten wiersz znika. */
  protected readonly pro = computed(() =>
    this.plan.isPro() ? this.proRows.filter((r) => r.title !== TOPICS_ROW) : this.proRows,
  );
  private readonly proRows: Row[] = [
    {
      title: 'Test wiedzy z nowymi pytaniami',
      text: `Każda próba losuje z ${STATS.knowledge} pytań zamiast z ${STATS.knowledgeFree}.`,
      run: () => {
        if (this.paywall.require('fullBank')) this.launcher.free('knowledge-exam');
      },
    },
    {
      title: 'Pełna symulacja MultiSelect',
      text: '400 pytań na czas, bez cofania. Tyle mniej więcej ma prawdziwy test.',
      run: () => this.launcher.simulation(),
    },
    {
      title: 'Próbna rozmowa kwalifikacyjna',
      text: 'Pytania, dopytania i ocena w 15 kryteriach z arkusza.',
      run: () => void this.router.navigate(['/rozmowa']),
    },
    {
      title: 'Powtórka błędów',
      text: 'Sesja z pytań, na których tracisz punkty.',
      run: () => {
        if (this.paywall.require('mistakeReview')) void this.router.navigate(['/powtorki']);
      },
    },
    {
      title: TOPICS_ROW,
      text: `${Object.keys(STATS.topics).length} tematów, na przykład kontrola drogowa albo stopnie.`,
      run: () => this.paywall.open('fullBank'),
    },
    {
      title: 'Własny zestaw',
      text: 'Wybierasz kategorie, liczbę pytań i tempo.',
      run: () => {
        if (this.paywall.require('fullBank')) void this.router.navigate(['/trening']);
      },
    },
  ];
}
