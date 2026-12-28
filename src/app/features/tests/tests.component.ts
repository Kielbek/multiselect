import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import STATS from '../../../content/stats.json';
import { PlanService } from '../../core/services/plan.service';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { questionsLabel } from '../../shared/ui/format';
import { ProBadgeComponent } from '../../shared/ui/pro-badge.component';
import { TopicsComponent } from '../dashboard/topics.component';
import { MainTestsComponent } from './main-tests.component';

/** Wszystkie testy i ćwiczenia w jednym miejscu. Każdy wiersz od razu coś uruchamia. */
@Component({
  selector: 'app-tests',
  imports: [RouterLink, MainTestsComponent, ProBadgeComponent, TopicsComponent],
  template: `
    <div class="page space-y-5">
      <header>
        <h1 class="text-3xl">Wybierz test</h1>
        <p class="text-muted mt-2">Zaczynasz od razu, za darmo i bez konta.</p>
      </header>

      @if (launcher.message(); as message) {
        <p role="alert" class="bg-warn-soft text-warn rounded-md p-3 text-sm">{{ message }}</p>
      }

      <app-main-tests />

      <section class="panel" aria-labelledby="ms">
        <h2 id="ms" class="text-lg">Więcej z MultiSelect</h2>
        <ul class="divide-line mt-2 divide-y">
          <li class="row">
            <div class="mr-auto">
              <h3 class="flex flex-wrap items-center gap-2">
                Pełna symulacja
                @if (!plan.isPro()) {
                  <app-pro-badge [locked]="true" />
                }
              </h3>
              <p class="text-muted text-sm">
                400 pytań na czas, bez cofania. Tyle mniej więcej ma prawdziwy test.
              </p>
            </div>
            <button
              type="button"
              class="btn"
              aria-label="Zacznij: Pełna symulacja"
              (click)="launcher.simulation()"
            >
              Zacznij
            </button>
          </li>
          @for (p of parts; track p.preset) {
            <li class="row">
              <div class="mr-auto">
                <h3>{{ p.title }}</h3>
                <p class="text-muted text-sm">{{ p.text }}</p>
              </div>
              <button
                type="button"
                class="btn"
                [attr.aria-label]="'Zacznij: ' + p.title"
                (click)="launcher.free(p.preset)"
              >
                Zacznij
              </button>
            </li>
          }
        </ul>
        <p class="text-muted border-line mt-2 border-t pt-4 text-sm">
          To nasze własne zadania, ułożone tak, żeby przećwiczyć ten rodzaj testu. Oficjalne pytania
          MultiSelect nie są publiczne.
          <a routerLink="/poradniki/test-multiselect-policja" class="text-accent underline"
            >Jak wygląda prawdziwy test</a
          >
        </p>
      </section>

      <section class="panel" aria-labelledby="know">
        <h2 id="know" class="text-lg">Więcej z testu wiedzy</h2>
        <div class="row">
          <div class="mr-auto">
            <h3>Krótka próba</h3>
            <p class="text-muted text-sm">10 pytań bez zegara, z wyjaśnieniem po każdym.</p>
          </div>
          <button
            type="button"
            class="btn"
            aria-label="Zacznij: Krótka próba testu wiedzy"
            (click)="launcher.free('mini-knowledge')"
          >
            Zacznij
          </button>
        </div>
        <app-topics />
      </section>

      <section class="panel" aria-labelledby="memory">
        <h2 id="memory" class="text-lg">Pamięć i spostrzegawczość</h2>
        <ul class="divide-line mt-2 divide-y">
          @for (e of exercises; track e.path) {
            <li class="row">
              <div class="mr-auto">
                <h3>{{ e.title }}</h3>
                <p class="text-muted text-sm">{{ e.text }}</p>
              </div>
              <a [routerLink]="e.path" class="btn" [attr.aria-label]="'Zacznij: ' + e.title"
                >Zacznij</a
              >
            </li>
          }
        </ul>
      </section>

      <section class="panel flex flex-wrap items-center gap-x-6 gap-y-3" aria-labelledby="own">
        <div class="mr-auto">
          <h2 id="own" class="flex flex-wrap items-center gap-2 text-lg">
            Własny zestaw
            @if (!plan.isPro()) {
              <app-pro-badge [locked]="true" />
            }
          </h2>
          <p class="text-muted text-sm">
            Wybierasz kategorie, liczbę pytań i tempo. W bazie jest {{ all }}.
          </p>
        </div>
        <a routerLink="/trening" class="btn" aria-label="Ułóż własny zestaw">Ułóż</a>
      </section>
    </div>
  `,
  styles: `
    .row {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding-block: 1rem;
    }
  `,
})
export class TestsComponent {
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly plan = inject(PlanService);
  protected readonly all = questionsLabel(STATS.all);
  protected readonly parts = [
    {
      preset: 'pair-preview',
      title: 'Pytania o charakter',
      text: '5 par pytań. Zobaczysz, jak test porównuje Twoje odpowiedzi.',
    },
    {
      preset: 'mini-verbal',
      title: 'Zadania językowe',
      text: '10 zadań z podpowiedzią i wyjaśnieniem.',
    },
    {
      preset: 'mini-figural',
      title: 'Zadania graficzne',
      text: '10 zadań: matryce, ciągi i obroty figur.',
    },
  ] as const;
  protected readonly exercises = [
    {
      path: '/trening-zdarzenia',
      title: 'Pamięć zdarzeń',
      text: 'Czytasz krótki opis i odpowiadasz na cztery pytania z pamięci.',
    },
    {
      path: '/trening-wzrokowy',
      title: 'Trening wzrokowy',
      text: 'Układ pól, fragmenty zdjęć i obracanie sześcianu.',
    },
  ];
}
