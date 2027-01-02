import { IconComponent } from '../../shared/ui/icon.component';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { INTERVALS } from '../../core/logic/study';
import { DEMO, GUIDES, UNITS } from '../content/content';
import STATS from '../../../content/stats.json';
import { questionsLabel } from '../../shared/ui/format';
import { ProOfferComponent } from '../../shared/components/pro-offer.component';
import { TryQuestionComponent } from '../content/try-question.component';

const REVIEW_DAYS = INTERVALS.map((_, i) =>
  INTERVALS.slice(0, i + 1).reduce<number>((a, b) => a + b, 0),
);

@Component({
  selector: 'app-landing',
  imports: [IconComponent, RouterLink, ProOfferComponent, TryQuestionComponent],
  template: `
    <section class="border-line border-b bg-[#e6eef7] dark:bg-[#172940]">
      <div
        class="page grid items-center gap-6 pt-10 pb-0! lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:pt-0"
      >
        <div class="lg:py-14">
          <h1
            class="text-[2.55rem] leading-[1.06] tracking-[-0.05em] sm:text-6xl lg:text-[clamp(3.35rem,4.7vw,4.1rem)]"
          >
            Przygotuj się do<br />testów do Policji
          </h1>
          <p class="text-muted mt-5 max-w-lg text-base leading-relaxed sm:text-lg">
            Zrób próbny test MultiSelect: 24 zadania na czas. W raporcie zobaczysz wynik i to, co
            jeszcze przećwiczyć.
          </p>
          <div class="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
            <button
              type="button"
              class="btn btn-primary min-h-13 px-6 text-base max-sm:w-full"
              (click)="launcher.free('diagnostic')"
            >
              Zacznij test MultiSelect
            </button>
            <a
              routerLink="/testy"
              class="flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
              >Wszystkie testy <app-icon name="arrow"
            /></a>
          </div>
          <p class="text-muted mt-3 text-sm max-sm:text-center">
            Test jest bezpłatny. Nie musisz zakładać konta.
          </p>
        </div>
        <div class="relative mx-auto w-full max-w-sm self-end lg:mt-10 lg:max-w-[29rem]">
          <img
            class="relative block w-full"
            src="/assets/patrol-800.webp"
            srcset="
              /assets/patrol-480.webp  480w,
              /assets/patrol-800.webp  800w,
              /assets/patrol.webp     1254w
            "
            sizes="(min-width: 1024px) 464px, 384px"
            width="1254"
            height="1254"
            fetchpriority="high"
            alt="Policjantka i policjant w granatowych mundurach polskiej Policji"
          />
        </div>
      </div>
    </section>

    <section class="bg-surface border-line border-b" aria-label="Test wiedzy i rekrutacja">
      <div class="page grid gap-10 py-10 lg:grid-cols-2 lg:gap-20 lg:py-14">
        <div>
          <h2 class="text-3xl">Próbny test wiedzy</h2>
          <p class="text-muted mt-4 max-w-md leading-relaxed">
            Masz 40 minut na 40 pytań, tak jak podczas naboru. Po teście zobaczysz wynik w każdym
            temacie i wyjaśnienie trzech błędów.
          </p>
          <div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
            <button type="button" class="btn px-5" (click)="launcher.free('knowledge-exam')">
              Rozwiąż test
            </button>
            <button
              type="button"
              class="text-accent min-h-11 text-sm font-semibold hover:underline"
              (click)="launcher.free('mini-knowledge')"
            >
              Zacznij od 10 pytań
            </button>
          </div>
          <p class="text-muted mt-3 text-sm">Pełna baza zawiera {{ knowledge }}.</p>
        </div>
        <nav aria-label="Przydatne w rekrutacji" class="border-line border-t">
          @for (link of shortcuts; track link.path) {
            <a
              [routerLink]="link.path"
              class="border-line hover:text-accent flex min-h-14 items-center justify-between gap-4 border-b py-3 font-semibold"
            >
              {{ link.title }} <app-icon class="text-accent" name="arrow" />
            </a>
          }
        </nav>
      </div>
    </section>
    <section
      class="page grid items-center gap-8 py-12 lg:grid-cols-2 lg:gap-20 lg:py-16"
      aria-labelledby="sample"
    >
      <div>
        <h2 id="sample" class="text-3xl sm:text-4xl">Zadania graficzne</h2>
        <p class="text-muted mt-5 max-w-md text-lg leading-relaxed">
          Spójrz na figury w każdym wierszu. Co zmienia się w ich kształcie i wypełnieniu?
        </p>
        <p class="text-muted mt-3 max-w-md leading-relaxed">
          Wybierz brakującą figurę z sześciu odpowiedzi. Od razu zobaczysz wyjaśnienie.
        </p>
        <button
          type="button"
          class="text-accent mt-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          (click)="launcher.free('mini-figural')"
        >
          Przećwicz 10 zadań <app-icon name="arrow" />
        </button>
        <a
          routerLink="/trening-wzrokowy"
          class="text-accent flex min-h-11 items-center gap-2 font-semibold hover:underline"
          >Pamięć, zdjęcia i obracanie brył <app-icon name="arrow"
        /></a>
      </div>
      <div class="panel w-full max-w-lg justify-self-center">
        <app-try-question [q]="demo" />
      </div>
    </section>
    <section class="bg-[#102945] text-white" aria-labelledby="stages">
      <div class="page grid items-start gap-8 py-12 lg:grid-cols-[2fr_3fr] lg:gap-20 lg:py-16">
        <div>
          <h2 id="stages" class="text-3xl sm:text-4xl">Etapy rekrutacji</h2>
          <p class="mt-5 max-w-md leading-relaxed text-blue-100">
            Wybierz etap, żeby sprawdzić wymagania i sposób przygotowania. Dokładną kolejność i
            terminy ustala komenda.
          </p>
          <a
            routerLink="/rekrutacja"
            class="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md border border-blue-200/50 px-4 text-sm font-semibold hover:bg-white/10"
            ><app-icon name="calendar" />Zapisz swoje terminy</a
          >
        </div>
        <ol class="divide-y divide-white/20 border-y border-white/20">
          @for (s of stages; track s.path) {
            <li>
              <a [routerLink]="s.path" class="group flex items-center gap-4 py-4 sm:gap-6">
                <span class="text-sm font-semibold text-blue-300 tabular-nums" aria-hidden="true"
                  >0{{ $index + 1 }}</span
                >
                <span class="flex-1"
                  ><span class="block text-lg font-semibold group-hover:underline">{{
                    s.name
                  }}</span>
                  <span class="block text-sm leading-relaxed text-blue-100">{{
                    s.text
                  }}</span></span
                >
                <app-icon name="arrow" class="text-blue-200" />
              </a>
            </li>
          }
        </ol>
      </div>
    </section>
    <section class="bg-surface border-line border-b" aria-labelledby="how">
      <div class="page grid items-center gap-8 py-12 lg:grid-cols-2 lg:gap-20 lg:py-16">
        <div>
          <h2 id="how" class="text-3xl sm:text-4xl">Plan powtórek</h2>
          <p class="text-muted mt-5 max-w-md leading-relaxed">
            Po poprawnej odpowiedzi wrócisz do pytania po 1, 3, 7, 14 i 30 dniach. Jeśli popełnisz
            błąd, od razu poznasz wyjaśnienie.
          </p>
          <p class="text-muted mt-3 max-w-md leading-relaxed">
            Podaj datę testu, żeby rozłożyć naukę w czasie. Ostatnie trzy dni zostaną na powtórki.
          </p>
          <a
            routerLink="/pulpit"
            class="text-accent mt-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
            >Otwórz plan nauki <app-icon name="arrow"
          /></a>
        </div>
        <figure>
          <figcaption class="mb-4 font-semibold">Jedno pytanie przez osiem tygodni</figcaption>
          <div class="grid grid-cols-7 gap-1.5 text-sm tabular-nums" aria-hidden="true">
            @for (d of weeks; track d.day) {
              <span
                class="grid h-8 place-items-center rounded-sm"
                [class]="d.on ? 'bg-primary text-primary-ink font-bold' : 'bg-sunken text-muted'"
                >{{ d.day }}</span
              >
            }
          </div>
          <p class="text-muted mt-4 text-sm">
            <span aria-hidden="true" class="bg-primary mr-2 inline-block size-3 rounded-sm"></span
            >Dni nauki przy poprawnych odpowiedziach: {{ reviewDays.join(', ') }}.
          </p>
        </figure>
      </div>
    </section>
    <div class="page py-12 lg:py-16">
      <app-pro-offer
        heading="Darmowy start, PRO na poważne przygotowanie"
        ownedHeading="Masz plan PRO"
        text="Najpierw sprawdź się za darmo. PRO kupujesz wtedy, gdy chcesz ćwiczyć dalej."
      >
        <div class="grid gap-x-12 gap-y-6 border-t border-white/20 pt-5 md:grid-cols-2">
          @for (c of plans; track c.name) {
            <div>
              <h3 class="text-lg">{{ c.name }}</h3>
              <ul class="mt-3 space-y-2">
                @for (i of c.items; track i) {
                  <li class="flex gap-2 text-blue-100"><span aria-hidden="true">✓</span>{{ i }}</li>
                }
              </ul>
            </div>
          }
        </div>
      </app-pro-offer>
    </div>
    <div class="page grid gap-x-20 gap-y-10 pb-12 lg:grid-cols-2 lg:pb-16">
      <section aria-labelledby="guides">
        <h2 id="guides" class="text-2xl">Poradniki</h2>
        <ul class="divide-line border-line mt-5 divide-y border-y">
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
          class="text-accent mt-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          >Wszystkie poradniki <app-icon name="arrow"
        /></a>
      </section>
      <section aria-labelledby="units">
        <h2 id="units" class="text-2xl">Jednostki i służby</h2>
        <ul class="divide-line border-line mt-5 divide-y border-y">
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
          class="text-accent mt-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          >Porównaj jednostki <app-icon name="arrow"
        /></a>
      </section>
    </div>

    <section class="border-line border-y bg-surface" aria-labelledby="method">
      <div class="page flex flex-wrap items-center justify-between gap-5 py-9">
        <div>
          <h2 id="method" class="text-xl">Skąd pochodzą pytania?</h2>
          <p class="text-muted mt-2 max-w-2xl leading-relaxed">
            Zadania psychologiczne opracowaliśmy na potrzeby treningu. Nie pochodzą z oficjalnego
            testu MultiSelect-R.
          </p>
        </div>
        <a routerLink="/metodologia" class="btn">Jak liczymy wyniki <app-icon name="arrow" /></a>
      </div>
    </section>
  `,
})
export class LandingComponent {
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly shortcuts = [
    {
      path: '/poradniki/multiselect-przykladowe-pytania',
      title: 'MultiSelect: przykładowe pytania',
    },
    { path: '/kalkulator-punktow-policja', title: 'Kalkulator punktów za sprawność' },
    { path: '/nabor-do-policji-wojewodztwa', title: 'Mapa komend i punkty rekrutacji' },
    { path: '/quiz-stanowiska-w-policji', title: 'Które stanowisko do Ciebie pasuje?' },
    { path: '/pulpit', title: 'Twój plan nauki i wyniki' },
  ];
  protected readonly plans = [
    {
      name: 'Za darmo',
      items: [
        'Próbny test MultiSelect i próbny test wiedzy',
        'Krótkie ćwiczenia z językiem, figurami i pamięcią',
        'Codzienne powtórki, kalkulator i wszystkie poradniki',
      ],
    },
    {
      name: 'W PRO także',
      items: [
        `Cała baza, ${questionsLabel(STATS.all)}, w tym ${STATS.knowledge} z testu wiedzy`,
        'Symulacja 400 pytań i próbna rozmowa kwalifikacyjna',
        'Wszystkie błędy z wyjaśnieniem i powtórka tego, co nie wychodzi',
      ],
    },
  ];
  protected readonly demo = DEMO;
  protected readonly knowledge = questionsLabel(STATS.knowledge);
  /** Dzień 1. to pierwsza poprawna odpowiedź, kolejne wynikają z odstępów 1, 3, 7, 14, 30. */
  protected readonly reviewDays = REVIEW_DAYS.map((day) => day + 1);
  protected readonly weeks = Array.from({ length: 56 }, (_, i) => ({
    day: i + 1,
    on: REVIEW_DAYS.includes(i),
  }));
  protected readonly stages: { name: string; text: string; path: string }[] = [
    {
      name: 'Dokumenty',
      text: 'Podanie, kwestionariusz i kopie świadectw.',
      path: '/poradniki/dokumenty-do-policji',
    },
    {
      name: 'Test wiedzy',
      text: '40 pytań w 40 minut, bez progu.',
      path: '/poradniki/test-wiedzy-do-policji',
    },
    {
      name: 'Test sprawności',
      text: 'Cztery próby, od 32 punktów.',
      path: '/poradniki/test-sprawnosci-fizycznej-policja',
    },
    {
      name: 'Badanie psychologiczne',
      text: 'Test na komputerze i rozmowa z psychologiem.',
      path: '/poradniki/test-multiselect-policja',
    },
    {
      name: 'Rozmowa kwalifikacyjna',
      text: 'Do 30 minut, od 36 punktów.',
      path: '/poradniki/rozmowa-kwalifikacyjna-policja',
    },
    {
      name: 'Komisja lekarska',
      text: 'Wzrok, waga i ogólny stan zdrowia.',
      path: '/poradniki/komisja-lekarska-do-policji',
    },
  ];
  protected readonly guides = GUIDES.slice(0, 6);
  protected readonly units = UNITS;
}
