import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { INTERVALS } from '../../core/logic/study';
import { DEMO, GUIDES, UNITS } from '../content/content';
import STATS from '../../../content/stats.json';
import { Scene, SceneComponent } from '../../shared/ui/scene.component';
import { questionsLabel } from '../../shared/ui/format';
import { TryQuestionComponent } from '../content/try-question.component';

const REVIEW_DAYS = INTERVALS.map((_, i) =>
  INTERVALS.slice(0, i + 1).reduce<number>((a, b) => a + b, 0),
);

@Component({
  selector: 'app-landing',
  imports: [RouterLink, SceneComponent, TryQuestionComponent],
  template: `
    <section class="block-lead relative overflow-hidden rounded-none! p-0!">
      <!-- Powiększone figury z zadań. -->
      <svg
        viewBox="0 0 1200 640"
        preserveAspectRatio="xMinYMax slice"
        class="absolute inset-0 size-full max-lg:hidden"
        aria-hidden="true"
      >
        <circle class="tone-coral fill-(--t-bg)" cx="640" cy="60" r="110" />
        <path class="tone-green fill-(--t-bg)" d="M560 640 720 350l160 290z" />
        <path class="tone-yellow fill-(--t-bg)" d="M1000-60h260v330h-260z" />
      </svg>
      <div
        class="page relative grid items-center gap-10 pt-10 pb-12 lg:grid-cols-[1.15fr_1fr] lg:gap-14 lg:py-16"
      >
        <div>
          <h1 class="text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-[4rem]">
            Przygotuj się do testów do Policji
          </h1>
          <p class="mt-6 max-w-lg text-lg text-pretty">
            Test wiedzy i badanie psychologiczne w jednym miejscu. Uczysz się 15 minut dziennie, a
            aplikacja pilnuje powtórek i pokazuje, co jeszcze sprawia Ci kłopot.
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
          <p class="mt-4 text-sm">24 pytania na czas, za darmo i bez konta.</p>
        </div>
        <div class="sheet-white rounded-lg p-5 sm:p-7"><app-try-question [q]="demo" /></div>
      </div>
    </section>

    <section class="page grid items-start gap-5 pt-14 pb-0! lg:grid-cols-2" aria-label="Narzędzia">
      <div class="tone-panel tone-blue flex h-full flex-col items-start">
        <h2 class="text-2xl">Test wiedzy: 40 punktów do wzięcia</h2>
        <p class="mt-3 mb-5 text-pretty">
          {{ knowledge }} o Policji i przepisach. Przy każdej odpowiedzi jest artykuł ustawy.
          Darmowy próbny test ma 40 pytań i 40 minut, jak w naborze.
        </p>
        <div class="mt-auto flex flex-wrap gap-3 max-sm:w-full">
          <button
            type="button"
            class="btn btn-primary max-sm:w-full"
            (click)="launcher.free('knowledge-exam')"
          >
            Zrób próbny test
          </button>
          <button type="button" class="btn max-sm:w-full" (click)="launcher.free('mini-knowledge')">
            Najpierw 10 pytań
          </button>
        </div>
      </div>
      <div class="tone-panel tone-yellow flex h-full flex-col items-start">
        <h2 class="text-2xl">Ile masz już punktów?</h2>
        <p class="mt-3 mb-5 text-pretty">
          Wpisz wyniki rzutu, siadów i biegów. Kalkulator poda punkty i powie, ile brakuje do
          następnego progu.
        </p>
        <a routerLink="/kalkulator-punktow-policja" class="btn mt-auto">Policz punkty</a>
      </div>
      <div class="tone-panel tone-green flex h-full flex-col items-start">
        <h2 class="text-2xl">Gdzie złożyć dokumenty?</h2>
        <p class="mt-3 mb-5 text-pretty">
          Wybierz województwo na mapie. Zobaczysz adres, godziny, punkty kandydatów i dodatek do
          mieszkania.
        </p>
        <a routerLink="/nabor-do-policji-wojewodztwa" class="btn mt-auto">Otwórz mapę</a>
      </div>
      <div class="tone-panel tone-coral flex h-full flex-col items-start">
        <h2 class="text-2xl">Dzielnicowy czy drogówka?</h2>
        <p class="mt-3 mb-5 text-pretty">
          Odpowiedz na siedem pytań i sprawdź, które stanowisko do Ciebie pasuje i jak do niego
          dojść.
        </p>
        <a routerLink="/quiz-stanowiska-w-policji" class="btn mt-auto">Zrób quiz</a>
      </div>
    </section>

    <section class="page pt-14 pb-0!" aria-labelledby="stages">
      <h2 id="stages" class="text-3xl sm:text-4xl">Co Cię czeka w rekrutacji</h2>
      <ol class="mt-6 grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        @for (s of stages; track s.path) {
          <li>
            <a [routerLink]="s.path" class="group flex items-center gap-4 sm:block">
              <app-scene
                class="h-21 w-28 shrink-0 overflow-hidden rounded-lg sm:h-44 sm:w-full"
                [name]="s.art"
              />
              <span class="block sm:mt-3">
                <span class="group-hover:text-accent block text-lg font-bold group-hover:underline"
                  >{{ $index + 1 }}. {{ s.name }}</span
                >
                <span class="text-muted block">{{ s.text }}</span>
              </span>
            </a>
          </li>
        }
      </ol>
      <p class="text-muted mt-5">
        Kolejność ustala komenda. Swoje daty zapiszesz w
        <a routerLink="/rekrutacja" class="text-accent underline">Mojej rekrutacji</a>.
      </p>
    </section>

    <section class="page grid gap-10 py-14 lg:grid-cols-2 lg:gap-14" aria-labelledby="how">
      <div>
        <h2 id="how" class="text-3xl sm:text-4xl">Pięć powtórek zamiast kucia</h2>
        <p class="mt-4 max-w-lg text-lg text-pretty">
          To, co umiesz, wraca po 1, 3, 7, 14 i 30 dniach. Błąd wraca od razu, z wyjaśnieniem.
        </p>
        <p class="text-muted mt-4 max-w-lg">
          Podaj datę testu, a nowe zadania rozłożą się na dni, które zostały. Ostatnie trzy dni są
          tylko na powtórki.
        </p>
      </div>
      <figure>
        <div class="grid max-w-xl grid-flow-col grid-cols-8 grid-rows-7 gap-1" aria-hidden="true">
          @for (d of weeks; track d.day) {
            <span
              class="grid h-8 place-items-center sm:h-10 text-sm font-bold tabular-nums"
              [class]="d.on ? 'bg-primary text-primary-ink' : 'bg-sunken'"
              >{{ d.on ? d.day : '' }}</span
            >
          }
        </div>
        <figcaption class="text-muted mt-3 text-sm">
          Jedno zadanie przez osiem tygodni. Niebieskie pola to dni, w których je widzisz.
        </figcaption>
      </figure>
    </section>

    <div class="page grid gap-x-14 gap-y-10 py-0! lg:grid-cols-2">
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

    <section class="page py-12">
      <p class="max-w-3xl text-lg">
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
  protected readonly knowledge = questionsLabel(STATS.knowledge);
  /** Dzień 1. to pierwsza poprawna odpowiedź, kolejne wynikają z odstępów 1, 3, 7, 14, 30. */
  protected readonly weeks = Array.from({ length: 56 }, (_, i) => ({
    day: i + 1,
    on: REVIEW_DAYS.includes(i),
  }));
  protected readonly stages: { name: string; text: string; art: Scene; path: string }[] = [
    {
      name: 'Dokumenty',
      text: 'Podanie, kwestionariusz i kopie świadectw.',
      art: 'dokumenty',
      path: '/poradniki/dokumenty-do-policji',
    },
    {
      name: 'Test wiedzy',
      text: '40 pytań w 40 minut, bez progu.',
      art: 'wiedza',
      path: '/poradniki/test-wiedzy-do-policji',
    },
    {
      name: 'Test sprawności',
      text: 'Cztery próby, od 32 punktów.',
      art: 'bieg',
      path: '/poradniki/test-sprawnosci-fizycznej-policja',
    },
    {
      name: 'Badanie psychologiczne',
      text: 'Test na komputerze i rozmowa z psychologiem.',
      art: 'test',
      path: '/poradniki/test-multiselect-policja',
    },
    {
      name: 'Rozmowa kwalifikacyjna',
      text: 'Do 30 minut, od 36 punktów.',
      art: 'rozmowa',
      path: '/poradniki/rozmowa-kwalifikacyjna-policja',
    },
    {
      name: 'Komisja lekarska',
      text: 'Wzrok, waga i ogólny stan zdrowia.',
      art: 'lekarz',
      path: '/poradniki/komisja-lekarska-do-policji',
    },
  ];
  protected readonly guides = GUIDES.slice(0, 6);
  protected readonly units = UNITS;
}
