import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecruitmentService } from '../../core/services/recruitment.service';
import { CommandCardComponent } from './command-card.component';
import { Order, findCommand, guidePath, ordered } from './commands';
import { PolandMapComponent } from './poland-map.component';

@Component({
  selector: 'app-commands',
  imports: [RouterLink, PolandMapComponent, CommandCardComponent],
  template: `
    <div class="page">
      <h1 class="max-w-3xl text-4xl leading-none sm:text-6xl">Nabór do Policji w Twojej okolicy</h1>
      <p class="text-muted mt-4 max-w-2xl text-lg">
        Wybierz województwo. Zobaczysz adres, godziny, punkty z list i dodatek do mieszkania.
      </p>

      <div class="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
        <div>
          <label class="block max-w-sm">
            <span class="font-medium">Województwo lub miasto</span>
            <select class="field mt-2 text-base" (change)="pick($any($event.target).value)">
              <option value="" disabled [selected]="!selected()">Wybierz z listy</option>
              @for (c of byRegion; track c.id) {
                <option [value]="c.id" [selected]="c.id === selected()">
                  {{ c.region }}{{ c.id === 'warszawa' ? '' : ', ' + c.city }}
                </option>
              }
            </select>
          </label>
          <app-poland-map
            class="mt-5 max-w-xl"
            [selected]="selected()"
            (picked)="pick($event, true)"
          />
        </div>

        <section
          #panel
          class="block-lead scroll-mt-20 lg:sticky lg:top-22"
          aria-live="polite"
          aria-label="Wybrana komenda"
        >
          @if (command(); as c) {
            <app-command-card [command]="c" />
            @if (service.command() === c.id) {
              <p class="mt-4 text-center text-sm">
                To Twoja komenda. Jest też w zakładce
                <a routerLink="/rekrutacja" class="text-accent underline">Moja rekrutacja</a>.
              </p>
            } @else {
              <button type="button" class="btn mt-3 w-full" (click)="service.setCommand(c.id)">
                Zapisz jako moją komendę
              </button>
            }
          } @else {
            <h2 class="text-2xl">Dotknij województwa na mapie</h2>
            <p class="mt-2">
              Warszawa z okolicami ma osobny nabór, dlatego jest na mapie oddzielnie. Resztą
              Mazowsza zajmuje się komenda w Radomiu.
            </p>
          }
        </section>
      </div>

      <section class="mt-14" aria-labelledby="compare">
        <h2 id="compare" class="text-3xl">Porównaj komendy</h2>
        <p class="text-muted mt-3 max-w-2xl">
          Środkowy wynik oznacza, że połowa osób na liście miała tyle samo lub więcej punktów. Listy
          są z różnych miesięcy 2026 roku, więc traktuj je jako wskazówkę, a nie próg.
        </p>
        <div class="tabs mt-4" role="group" aria-label="Kolejność">
          @for (o of orders; track o.id) {
            <button
              type="button"
              class="tab"
              [attr.aria-pressed]="order() === o.id"
              (click)="order.set(o.id)"
            >
              {{ o.name }}
            </button>
          }
        </div>
        <table class="w-full max-w-3xl text-left max-sm:text-sm">
          <thead>
            <tr class="border-line border-b align-bottom">
              <th scope="col" class="py-3 pr-4 font-semibold">Komenda</th>
              <th scope="col" class="py-3 pr-4 text-right font-semibold">Środkowy wynik</th>
              <th scope="col" class="py-3 text-right font-semibold">Dodatek do mieszkania</th>
            </tr>
          </thead>
          <tbody>
            @for (c of rows(); track c.id) {
              <tr class="border-line border-b">
                <th scope="row" class="py-3 pr-4 font-normal">
                  <a [routerLink]="path(c)" class="text-accent font-semibold underline">{{
                    c.city
                  }}</a>
                  @if (c.id !== 'warszawa') {
                    <span class="text-muted block text-sm">{{ c.region }}</span>
                  }
                </th>
                <td class="py-3 pr-4 text-right tabular-nums">
                  {{ c.points?.median ?? 'Brak listy' }}
                </td>
                <td class="py-3 text-right whitespace-nowrap tabular-nums">{{ c.housing }} zł</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section class="mt-12 max-w-3xl" aria-labelledby="good">
        <h2 id="good" class="text-3xl">Zanim wybierzesz</h2>
        <ul class="mt-4 list-disc space-y-2 pl-5">
          <li>
            Terminy przyjęć w 2027 roku to 15 czerwca, 29 września i 30 grudnia. Zobacz,
            <a routerLink="/poradniki/terminy-przyjec-do-policji-2027" class="text-accent underline"
              >kiedy złożyć dokumenty</a
            >.
          </li>
          <li>Zadzwoń przed wizytą, bo godziny i adresy się zmieniają.</li>
          <li>
            Zapytaj o wolne miejsca w konkretnej komendzie. Zobacz,
            <a routerLink="/poradniki/ile-punktow-do-policji" class="text-accent underline"
              >kiedy punkty decydują o przyjęciu</a
            >.
          </li>
          <li>
            Dodatek do mieszkania możesz dostać po szkoleniu. Sprawdź
            <a
              routerLink="/poradniki/swiadczenie-mieszkaniowe-policjanta"
              class="text-accent underline"
              >jego zasady</a
            >.
          </li>
        </ul>
        <p class="text-muted mt-6 text-sm">
          Stan na 25.12.2026. Źródła do każdej liczby są w poradniku o danym mieście. Granice
          województw: Natural Earth. To niezależne narzędzie, nie strona Policji.
        </p>
      </section>
    </div>
  `,
})
export class CommandsComponent {
  protected readonly service = inject(RecruitmentService);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  protected readonly byRegion = ordered('region');
  protected readonly orders: { id: Order; name: string }[] = [
    { id: 'region', name: 'Alfabetycznie' },
    { id: 'median', name: 'Najniższe wyniki' },
    { id: 'housing', name: 'Najwyższy dodatek' },
  ];
  protected readonly order = signal<Order>('region');
  protected readonly rows = computed(() => ordered(this.order()));
  protected readonly path = guidePath;

  protected readonly selected = signal<string | null>(null);
  protected readonly command = computed(() => findCommand(this.selected()));

  constructor() {
    // Gotowy HTML nie zna zapisanej komendy, więc wczytujemy ją dopiero w przeglądarce.
    afterNextRender(() => {
      if (!this.selected()) this.selected.set(this.service.command() ?? null);
    });
  }

  protected pick(id: string, fromMap = false): void {
    this.selected.set(id);
    // Na telefonie karta jest pod mapą, więc po dotknięciu trzeba ją pokazać.
    if (fromMap && !matchMedia('(min-width: 64rem)').matches)
      setTimeout(() =>
        this.panel().nativeElement.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          block: 'start',
        }),
      );
  }
}
