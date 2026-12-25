import { DatePipe } from '@angular/common';
import { Component, DOCUMENT, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  DOCUMENTS,
  STEPS,
  Step,
  nextIntakes,
  retryDates,
  toCalendar,
} from '../../core/logic/recruitment';
import { RecruitmentService } from '../../core/services/recruitment.service';
import { dayKey } from '../../core/logic/study';
import { findCommand, guidePath } from '../tools/commands';
import { daysTo } from '../../shared/ui/format';

@Component({
  selector: 'app-recruitment',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page space-y-5">
      <h1 class="text-3xl">Moja rekrutacja</h1>

      <section class="block-lead" aria-labelledby="next">
        <h2 id="next" class="text-lg">Najbliższy termin</h2>
        @if (service.upcoming()[0]; as e) {
          <p class="mt-3 text-4xl leading-tight font-bold sm:text-5xl">{{ daysTo(e.days) }}</p>
          <p class="mt-3">
            {{ e.step.name }}, {{ e.date | date: 'dd.MM.yyyy' }}{{ e.time ? ', ' + e.time : '' }}
          </p>
          @if (e.step.bring) {
            <p class="text-muted mt-1">Zabierz: {{ e.step.bring }}.</p>
          }
          <button type="button" class="btn mt-5" (click)="download()">Dodaj do kalendarza</button>
        } @else if (service.passed() === steps.length) {
          <p class="mt-3 text-3xl font-bold">Wszystkie etapy zaliczone</p>
          <p class="mt-2">O przyjęciu decyduje teraz miejsce na liście kandydatów.</p>
        } @else {
          <p class="mt-2 max-w-xl">
            Wpisz datę z wezwania przy etapie poniżej. Data testu wiedzy lub badania ustawi też Twój
            plan nauki.
          </p>
        }
      </section>

      <div class="grid items-start gap-5 lg:grid-cols-3">
        <section class="panel lg:col-span-2" aria-labelledby="steps">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="steps" class="text-lg">Etapy</h2>
            <p class="text-muted text-sm">Zaliczone: {{ service.passed() }} z {{ steps.length }}</p>
          </div>
          <ol class="divide-line mt-2 divide-y">
            @for (s of steps; track s.id; let i = $index) {
              @let state = service.steps()[s.id] ?? {};
              <li class="py-5">
                <div class="flex gap-4">
                  <span
                    aria-hidden="true"
                    class="grid size-8 shrink-0 place-items-center rounded-md border text-sm font-bold"
                    [class]="
                      state.result === 'ok'
                        ? 'bg-ink text-page border-ink'
                        : state.result === 'fail'
                          ? 'border-bad text-bad'
                          : 'border-line'
                    "
                    >{{ state.result === 'ok' ? '✓' : state.result === 'fail' ? '✕' : i + 1 }}</span
                  >
                  <div class="min-w-0 flex-1">
                    <h3 [id]="'s-' + s.id" class="font-semibold">{{ s.name }}</h3>
                    <p class="text-muted mt-1 text-sm">
                      {{ s.note }}
                      @if (s.bring) {
                        Zabierz: {{ s.bring }}.
                      }
                      @if (s.guide; as g) {
                        <a [routerLink]="g.path" class="text-accent underline">{{ g.label }}</a>
                      }
                    </p>
                    <div
                      class="mt-3 flex flex-wrap gap-3 text-sm"
                      role="group"
                      [attr.aria-labelledby]="'s-' + s.id"
                    >
                      <label
                        >Data
                        <input
                          type="date"
                          class="field mt-1 block w-40"
                          [value]="state.date ?? ''"
                          (change)="service.update(s.id, { date: value($event) })"
                        />
                      </label>
                      @if (s.id !== 'documents' && s.id !== 'clearance') {
                        <label
                          >Godzina
                          <input
                            type="time"
                            class="field mt-1 block w-28"
                            [value]="state.time ?? ''"
                            (change)="service.update(s.id, { time: value($event) })"
                          />
                        </label>
                      }
                      <label
                        >Wynik
                        <select
                          class="field mt-1 block w-auto"
                          (change)="service.update(s.id, { result: $any(value($event)) })"
                        >
                          <option value="" [selected]="!state.result">Przede mną</option>
                          <option value="ok" [selected]="state.result === 'ok'">
                            {{ s.retry ? 'Zaliczony' : 'Zrobione' }}
                          </option>
                          @if (s.retry) {
                            <option value="fail" [selected]="state.result === 'fail'">
                              Niezaliczony
                            </option>
                          }
                        </select>
                      </label>
                    </div>
                    @if (state.result === 'fail') {
                      <div class="bg-sunken mt-4 rounded-md p-4 text-sm">
                        <label
                          >Dzień wskazany w piśmie z komendy
                          <input
                            type="date"
                            class="field mt-1 block w-40"
                            [value]="state.letter ?? ''"
                            (change)="service.update(s.id, { letter: value($event) })"
                          />
                        </label>
                        @if (retry(s); as r) {
                          <p class="mt-3 text-base">
                            Nowe postępowanie najwcześniej
                            <strong>{{ r.apply | date: 'dd.MM.yyyy' }}</strong>.
                            @if (r.exam) {
                              Samo badanie najwcześniej
                              <strong>{{ r.exam | date: 'dd.MM.yyyy' }}</strong>.
                            }
                          </p>
                        }
                        @if (s.id === 'psych') {
                          <p class="mt-2">
                            <a
                              routerLink="/poradniki/negatywny-wynik-testu-psychologicznego"
                              class="text-accent underline"
                              >Co zrobić po negatywnym wyniku</a
                            >
                          </p>
                        }
                      </div>
                    }
                  </div>
                </div>
              </li>
            }
          </ol>
        </section>

        <div class="space-y-5">
          <section class="panel" aria-labelledby="place">
            @if (command(); as c) {
              <h2 id="place" class="text-lg">Twoja komenda: {{ c.city }}</h2>
              <p class="mt-2">{{ c.place }}</p>
              @for (h of c.hours; track h[0]) {
                <p class="text-muted text-sm">{{ h[0] }}: {{ h[1] }}</p>
              }
              @if (c.phone) {
                <a
                  [href]="'tel:+48' + c.phone.replaceAll(' ', '')"
                  class="text-accent inline-flex min-h-11 items-center underline"
                  >{{ c.phone }}</a
                >
              }
              <div class="mt-2 flex flex-wrap gap-2">
                <a [routerLink]="guidePath(c)" class="btn">Poradnik</a>
                <a routerLink="/nabor-do-policji-wojewodztwa" class="btn">Zmień</a>
              </div>
            } @else {
              <h2 id="place" class="text-lg">Gdzie składasz dokumenty?</h2>
              <p class="mt-2">Wybierz komendę, a jej adres i telefon będą zawsze tutaj.</p>
              <a routerLink="/nabor-do-policji-wojewodztwa" class="btn mt-3">Wybierz na mapie</a>
            }
          </section>
          <section class="panel" aria-labelledby="docs">
            <h2 id="docs" class="text-lg">Dokumenty</h2>
            <ul class="mt-3 space-y-1">
              @for (d of documents; track d.id) {
                <li>
                  <label class="flex min-h-11 items-start gap-3 py-2">
                    <input
                      type="checkbox"
                      class="accent-accent mt-1 size-4 shrink-0"
                      [checked]="service.docs().includes(d.id)"
                      (change)="service.toggleDoc(d.id)"
                    />
                    <span
                      >{{ d.name }}
                      @if ($any(d).when; as when) {
                        <span class="text-muted block text-sm">{{ when }}</span>
                      }
                    </span>
                  </label>
                </li>
              }
            </ul>
            <p class="text-muted mt-3 text-sm">
              Pełną listę podaje ogłoszenie Twojej komendy. Kwestionariusz pobierzesz ze
              <a
                href="https://praca.policja.pl/"
                target="_blank"
                rel="noopener"
                class="text-accent underline"
                >strony rekrutacji Policji</a
              >.
            </p>
          </section>
          <section class="panel" aria-labelledby="missed">
            <h2 id="missed" class="text-lg">Nie możesz przyjść?</h2>
            <p class="mt-2">
              Napisz do komórki doboru, dlaczego. Masz na to 14 dni od wyznaczonego terminu.
            </p>
          </section>
          @if (intakes.length) {
            <section class="panel" aria-labelledby="intakes">
              <h2 id="intakes" class="text-lg">Terminy przyjęć do służby</h2>
              <ul class="mt-2 space-y-1">
                @for (day of intakes; track day) {
                  <li>{{ day | date: 'dd.MM.yyyy' }}</li>
                }
              </ul>
              <a
                routerLink="/poradniki/terminy-przyjec-do-policji-2027"
                class="text-accent mt-2 inline-flex min-h-11 items-center underline"
                >Kiedy złożyć dokumenty</a
              >
            </section>
          }
          <section class="panel" aria-labelledby="points">
            <h2 id="points" class="text-lg">Ile masz punktów?</h2>
            <a routerLink="/kalkulator-punktow-policja" class="btn mt-3">Policz punkty</a>
          </section>
        </div>
      </div>

      <div class="text-muted space-y-2 text-sm">
        <p>
          Terminy i listę dokumentów wzięliśmy z rozporządzenia
          <a
            href="https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20250000248"
            target="_blank"
            rel="noopener"
            class="text-accent underline"
            >Dz.U. 2025 poz. 248</a
          >. Kolejność etapów może być inna. Wiążące jest wezwanie z Twojej komendy.
        </p>
        <p>
          Zapis zostaje w tej przeglądarce.
          @if (service.started()) {
            <button type="button" class="text-accent min-h-11 underline" (click)="clear()">
              Wyczyść moją rekrutację
            </button>
          }
        </p>
      </div>
    </div>
  `,
})
export class RecruitmentComponent {
  protected readonly service = inject(RecruitmentService);
  private readonly document = inject(DOCUMENT);
  protected readonly command = computed(() => findCommand(this.service.command()));
  protected readonly guidePath = guidePath;
  protected readonly steps = STEPS;
  protected readonly documents = DOCUMENTS;
  protected readonly daysTo = daysTo;
  protected readonly intakes = nextIntakes(dayKey(new Date()));

  constructor() {
    this.service.refreshDay();
  }

  protected value = (e: Event) => (e.target as HTMLInputElement | HTMLSelectElement).value;
  protected retry = (s: Step) => retryDates(s, this.service.steps()[s.id] ?? {});

  protected download(): void {
    const url = URL.createObjectURL(
      new Blob([toCalendar(this.service.upcoming(), new Date())], { type: 'text/calendar' }),
    );
    const link = this.document.createElement('a');
    link.href = url;
    link.download = `rekrutacja-${dayKey(new Date())}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  protected clear(): void {
    if (confirm('Usunąć daty, wyniki, dokumenty i wybraną komendę?')) this.service.clear();
  }
}
