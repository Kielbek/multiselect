import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { ArtComponent } from '../../shared/ui/empty-state.component';
import { DEMO, GUIDES, UNITS } from '../content/content';
import { TryQuestionComponent } from '../content/try-question.component';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, TryQuestionComponent, ArtComponent],
  template: `
    <section
      class="page grid gap-10 items-center pt-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-20"
    >
      <div>
        <h1 class="text-4xl leading-[1.1] sm:text-5xl lg:text-[3.5rem]">
          Przygotuj się do testów do Policji
        </h1>
        <p class="text-muted mt-5 max-w-xl text-lg">
          Ćwicz zadania graficzne, logiczne i językowe 15 minut dziennie. Aplikacja pilnuje powtórek
          i pokazuje, co jeszcze sprawia Ci kłopot.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            class="btn btn-primary px-6 text-base max-sm:w-full"
            (click)="launcher.free('diagnostic')"
          >
            Zrób test diagnostyczny
          </button>
          <a
            routerLink="/poradniki/jak-dostac-sie-do-policji"
            class="btn px-6 text-base max-sm:w-full"
            >Zobacz etapy rekrutacji</a
          >
        </div>
        <p class="text-muted mt-4 text-sm">24 pytania na czas, za darmo i bez konta.</p>
      </div>
      <div class="bg-surface border-line rounded-lg border p-5 shadow-(--shadow-lift) sm:p-7">
        <h2 class="text-muted mb-3 text-sm font-medium">Spróbuj od razu</h2>
        <app-try-question [q]="demo" />
      </div>
    </section>

    <section class="page py-0!" aria-labelledby="how">
      <div class="block-navy sm:p-10!">
        <h2 id="how" class="text-2xl">Jak tu się uczysz</h2>
        <dl class="mt-6 grid gap-8 md:grid-cols-3">
          <div>
            <dt class="font-semibold">
              <app-art class="mb-4 -ml-5 w-40" name="calendar" />Podajesz datę testu
            </dt>
            <dd class="text-muted mt-2">
              Nowe zadania rozkładają się na dni, które zostały. Ostatnie trzy są tylko na powtórki.
            </dd>
          </div>
          <div>
            <dt class="font-semibold">
              <app-art class="mb-4 -ml-5 w-40" name="sheet" />Odpowiadasz i widzisz dlaczego
            </dt>
            <dd class="text-muted mt-2">
              Po każdym zadaniu w trybie nauki jest wyjaśnienie, a nie sam wynik.
            </dd>
          </div>
          <div>
            <dt class="font-semibold">
              <app-art class="mb-4 -ml-5 w-40" name="cards" />Wracasz w dobrym momencie
            </dt>
            <dd class="text-muted mt-2">
              To, co umiesz, wraca po 1, 3, 7, 14 i 30 dniach. Błąd wraca od razu.
            </dd>
          </div>
        </dl>
      </div>
    </section>

    <div class="page grid gap-5 py-5! lg:grid-cols-2">
      <section class="panel" aria-labelledby="guides">
        <h2 id="guides" class="text-2xl">Poradniki</h2>
        <ul class="divide-line mt-2 divide-y">
          @for (a of guides; track a.path) {
            <li>
              <a [routerLink]="a.path" class="hover:text-accent block py-3 hover:underline">{{
                a.title
              }}</a>
            </li>
          }
        </ul>
        <a
          routerLink="/poradniki"
          class="text-accent mt-2 inline-flex min-h-11 items-center underline"
          >Wszystkie poradniki</a
        >
      </section>
      <section class="panel" aria-labelledby="units">
        <h2 id="units" class="text-2xl">Dokąd możesz trafić</h2>
        <ul class="divide-line mt-2 divide-y">
          @for (u of units; track u.path) {
            <li>
              <a [routerLink]="u.path" class="group flex flex-wrap justify-between gap-x-6 py-3">
                <span class="group-hover:text-accent font-medium group-hover:underline">{{
                  u.short
                }}</span>
                <span class="text-muted">{{ u.who }}</span>
              </a>
            </li>
          }
        </ul>
        <a
          routerLink="/jednostki"
          class="text-accent mt-2 inline-flex min-h-11 items-center underline"
          >Porównaj jednostki</a
        >
      </section>
    </div>

    <section class="page pt-0!">
      <p class="bg-sunken rounded-lg p-5 sm:p-6">
        <strong>Bez udawania.</strong> Nie mamy pytań z prawdziwego testu MultiSelect-R i nikt nie
        powinien ich sprzedawać. Ćwiczysz na zadaniach, które ułożyliśmy sami.
        <a routerLink="/metodologia" class="text-accent underline"
          >Skąd to wiemy i jak liczymy wyniki</a
        >
      </p>
    </section>
  `,
})
export class LandingComponent {
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly demo = DEMO;
  protected readonly guides = GUIDES.slice(0, 6);
  protected readonly units = UNITS;
}
