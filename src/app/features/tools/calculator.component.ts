import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  EDUCATION,
  FITNESS_PASS,
  INTERVIEW_PASS,
  MAX,
  SKILLS,
  TRIALS,
  Trial,
  nextNorm,
  normRows,
  trialPoints,
} from '../../core/logic/points';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { SceneComponent } from '../../shared/ui/scene.component';
import { SelectComponent } from '../../shared/ui/select.component';
import { plural } from '../../shared/ui/format';

const number = (raw: string): number | null => {
  const n = Number(raw.trim().replace(',', '.'));
  return raw.trim() && Number.isFinite(n) && n >= 0 ? n : null;
};

@Component({
  selector: 'app-calculator',
  imports: [RouterLink, SelectComponent, SceneComponent],
  template: `
    <div class="page">
      <h1 class="max-w-3xl text-4xl leading-none sm:text-6xl">Kalkulator punktów do Policji</h1>
      <p class="text-muted mt-4 max-w-2xl text-lg">
        Wpisz swoje wyniki, a zobaczysz, ile to punktów i czy test sprawności jest zaliczony. Normy
        są takie same dla kobiet i mężczyzn.
      </p>

      <div class="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form class="space-y-6" (submit)="$event.preventDefault()">
          <fieldset class="panel">
            <legend class="float-left w-full text-xl font-bold">Test sprawności</legend>
            <ul class="divide-line clear-both divide-y pt-2">
              @for (t of rows(); track t.trial.id) {
                <li class="grid items-center gap-x-5 gap-y-2 py-4 sm:grid-cols-[1fr_9rem_5rem]">
                  <label [for]="t.trial.id" class="flex items-center gap-4 font-medium">
                    <app-scene
                      class="h-15 w-20 shrink-0 overflow-hidden rounded-md"
                      [name]="scenes[t.trial.id]"
                      [small]="true"
                    />
                    <span>
                      {{ t.trial.name }}
                      <span
                        class="text-muted block text-sm font-normal"
                        [id]="t.trial.id + '-tip'"
                        >{{ t.tip }}</span
                      >
                    </span>
                  </label>
                  <span class="flex items-center gap-2">
                    <input
                      [id]="t.trial.id"
                      class="field min-w-0 flex-1"
                      inputmode="decimal"
                      autocomplete="off"
                      [attr.aria-describedby]="t.trial.id + '-tip'"
                      [value]="raw()[t.trial.id] ?? ''"
                      (input)="setTrial(t.trial.id, $event)"
                    />
                    <span class="text-muted w-8 text-sm">{{ t.trial.unit }}</span>
                  </span>
                  <output
                    class="font-bold tabular-nums sm:text-right"
                    [class.text-bad]="t.points === 0"
                    [attr.for]="t.trial.id"
                    >{{ t.points === null ? '—' : t.points + ' pkt' }}</output
                  >
                </li>
              }
            </ul>
          </fieldset>

          <fieldset class="panel">
            <legend class="float-left w-full text-xl font-bold">Test wiedzy i rozmowa</legend>
            <div class="clear-both grid gap-5 pt-4 sm:grid-cols-2">
              <label class="block">
                <span class="font-medium">Test wiedzy</span>
                <span class="text-muted block text-sm">od 0 do 40, bez progu zaliczenia</span>
                <input
                  class="field mt-2"
                  inputmode="numeric"
                  autocomplete="off"
                  (input)="knowledge.set(points($event, 40))"
                />
              </label>
              <label class="block">
                <span class="font-medium">Rozmowa kwalifikacyjna</span>
                <span class="text-muted block text-sm">do 60, zaliczenie od 36</span>
                <input
                  class="field mt-2"
                  inputmode="numeric"
                  autocomplete="off"
                  (input)="interview.set(points($event, 60))"
                />
              </label>
            </div>
          </fieldset>

          <fieldset class="panel">
            <legend class="float-left w-full text-xl font-bold">Dodatkowe punkty</legend>
            <app-select
              class="clear-both flex flex-col gap-2 pt-4"
              label="Wykształcenie"
              labelClass="font-medium"
              [options]="educationOptions"
              [value]="education()"
              (changed)="education.set($event)"
            />
            <p class="mt-5 font-medium" id="skills">Umiejętności potwierdzone dokumentem</p>
            <ul class="mt-1 grid gap-x-8 sm:grid-cols-2" aria-labelledby="skills">
              @for (s of skillList; track s.id) {
                <li>
                  <label class="flex min-h-11 items-center gap-3 py-1.5">
                    <input
                      type="checkbox"
                      class="accent-accent size-4 shrink-0"
                      [checked]="skills().includes(s.id)"
                      (change)="toggle(s.id)"
                    />
                    <span>{{ s.name }}</span>
                    <span class="text-muted ml-auto text-sm whitespace-nowrap tabular-nums"
                      >{{ s.points }} pkt</span
                    >
                  </label>
                </li>
              }
            </ul>
          </fieldset>
        </form>

        <section class="block-lead lg:sticky lg:top-22" aria-labelledby="sum">
          <h2 id="sum" class="text-lg">Twój wynik</h2>
          <div aria-live="polite">
            <p class="mt-1 text-6xl leading-none font-bold tabular-nums">{{ total() }}</p>
            <p class="mt-2">na 160 możliwych, plus dodatkowe</p>
            <dl class="border-line mt-5 border-t">
              @for (r of summary(); track r.name) {
                <div class="border-line flex justify-between gap-4 border-b py-2.5">
                  <dt>{{ r.name }}</dt>
                  <dd class="font-bold tabular-nums">{{ r.value }}</dd>
                </div>
              }
            </dl>
            <p class="mt-4 font-medium">{{ verdict() }}</p>
            @if (interviewFailed()) {
              <p class="mt-2">Rozmowę zalicza się od {{ interviewPass }} punktów.</p>
            }
          </div>
          <button
            type="button"
            class="btn btn-primary mt-5 w-full"
            (click)="launcher.free('mini-knowledge')"
          >
            Ćwicz test wiedzy
          </button>
        </section>
      </div>

      <section class="mt-14" aria-labelledby="norms">
        <h2 id="norms" class="text-3xl">Tabela norm testu sprawności</h2>
        <p class="text-muted mt-3 max-w-2xl">
          Najwyżej 15 punktów za próbę. Minimum we wszystkich czterech daje dokładnie 32 punkty,
          czyli próg zaliczenia.
        </p>
        <div
          class="relative mt-5 overflow-x-auto"
          tabindex="0"
          role="region"
          aria-label="Tabela norm"
        >
          <table class="w-full text-left max-sm:text-sm">
            <thead>
              <tr class="border-line border-b align-bottom">
                <th scope="col" class="py-2 pr-4 font-semibold">Punkty</th>
                @for (t of trials; track t.id) {
                  <th scope="col" class="py-2 pr-3 font-semibold">{{ t.short }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (r of table; track r.points) {
                <tr class="border-line border-b">
                  <td class="py-2.5 pr-4 font-bold tabular-nums">{{ r.points }}</td>
                  @for (c of r.cells; track $index) {
                    <td class="py-2.5 pr-4 tabular-nums">
                      {{ c }}
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="mt-12 max-w-3xl" aria-labelledby="rules">
        <h2 id="rules" class="text-3xl">Jak liczą się punkty</h2>
        <ul class="mt-4 list-disc space-y-2 pl-5">
          <li>Test wiedzy to najwyżej 40 punktów, test sprawności 60 i rozmowa 60. Razem 160.</li>
          <li>
            Nie zaliczasz testu sprawności, jeśli w jednej próbie masz 0 punktów, nawet gdy suma
            przekracza 32.
          </li>
          <li>
            Dodatkowe punkty dostajesz za dokumenty. Dwa dokumenty tej samej kategorii liczą się
            raz.
          </li>
          <li>
            O kolejności na liście decyduje suma punktów. Nie ma stałego wyniku, który gwarantuje
            przyjęcie.
          </li>
          <li>
            Kalkulator dotyczy zwykłego naboru. Kontrterroryści, piloci i specjaliści CBZC mają inne
            zasady.
          </li>
        </ul>
        <p class="mt-6">
          Dalej:
          <a routerLink="/poradniki/test-sprawnosci-fizycznej-policja" class="text-accent underline"
            >jak wygląda test sprawności</a
          >,
          <a routerLink="/poradniki/test-wiedzy-do-policji" class="text-accent underline"
            >jak uczyć się do testu wiedzy</a
          >
          i
          <a routerLink="/poradniki/jak-dostac-sie-do-policji" class="text-accent underline"
            >wszystkie etapy rekrutacji</a
          >.
        </p>
        <h3 class="mt-8">Źródła</h3>
        <ul class="mt-2 space-y-2 text-sm">
          <li>
            <a
              href="https://praca.policja.pl/download/13/446311/RozporzadzeniewsprawiepostepowaniakwalifikacyjnegowobeckandydatowdosluzbywPolicj.pdf"
              target="_blank"
              rel="noopener"
              class="text-accent underline"
              >Rozporządzenie MSWiA z 14 lutego 2025 r. (Dz.U. 2025 poz. 248), załączniki nr 2 i
              8</a
            >
          </li>
          <li>
            <a
              href="https://praca.policja.pl/rdp/etapy-rekrutacji/punktowane-preferencje"
              target="_blank"
              rel="noopener"
              class="text-accent underline"
              >Policja: Punktowane preferencje</a
            >
          </li>
        </ul>
        <p class="text-muted mt-4 text-sm">
          To niezależne narzędzie, nie strona Policji. Wiążący jest wynik z Twojej komendy.
        </p>
      </section>
    </div>
  `,
})
export class CalculatorComponent {
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly trials = TRIALS;
  protected readonly scenes = {
    throw: 'rzut',
    situps: 'siady',
    turns: 'zmiana',
    poles: 'stojaki',
  } as const;
  protected readonly educationOptions = EDUCATION.map((e) => ({
    value: e.id as string,
    label: e.name,
    hint: e.points ? `${e.points} pkt` : undefined,
  }));
  protected readonly skillList = SKILLS;
  protected readonly interviewPass = INTERVIEW_PASS;

  protected readonly raw = signal<Partial<Record<Trial['id'], string>>>({});
  protected readonly knowledge = signal<number | null>(null);
  protected readonly interview = signal<number | null>(null);
  protected readonly education = signal<string>('none');
  protected readonly skills = signal<string[]>([]);

  protected readonly table = normRows(TRIALS[0]).map(({ points }, i) => ({
    points,
    cells: TRIALS.map((t) => normRows(t)[i].range),
  }));

  protected readonly rows = computed(() =>
    TRIALS.map((trial) => {
      const value = number(this.raw()[trial.id] ?? '');
      const minimum = this.limit(trial, trial.norms.at(-1)![0]);
      if (value === null) return { trial, points: null, tip: `Zaliczenie: ${minimum}` };
      const next = nextNorm(trial, value);
      return {
        trial,
        points: trialPoints(trial, value),
        tip: next
          ? `${plural(next.points, 'punkt', 'punkty', 'punktów')} za ${this.limit(trial, next.limit)}`
          : 'Maksimum',
      };
    }),
  );
  protected readonly fitness = computed(() => this.rows().reduce((s, r) => s + (r.points ?? 0), 0));
  protected readonly extra = computed(
    () =>
      (EDUCATION.find((e) => e.id === this.education())?.points ?? 0) +
      SKILLS.filter((s) => this.skills().includes(s.id)).reduce((s, x) => s + x.points, 0),
  );
  protected readonly total = computed(
    () => this.fitness() + (this.knowledge() ?? 0) + (this.interview() ?? 0) + this.extra(),
  );
  protected readonly summary = computed(() => [
    { name: 'Test sprawności', value: `${this.fitness()} / ${MAX.fitness}` },
    { name: 'Test wiedzy', value: `${this.knowledge() ?? 0} / ${MAX.knowledge}` },
    { name: 'Rozmowa', value: `${this.interview() ?? 0} / ${MAX.interview}` },
    { name: 'Dodatkowe', value: `${this.extra()}` },
  ]);
  protected readonly verdict = computed(() => {
    const rows = this.rows();
    const failed = rows.filter((r) => r.points === 0);
    if (failed.length)
      return `Test sprawności niezaliczony. Do poprawy: ${failed.map((r) => r.trial.name.split(',')[0].toLowerCase()).join(', ')}.`;
    if (rows.some((r) => r.points === null))
      return 'Wpisz wyniki czterech prób, żeby sprawdzić, czy test jest zaliczony.';
    return `Test sprawności zaliczony. Próg to ${FITNESS_PASS} punkty.`;
  });
  protected readonly interviewFailed = computed(() => {
    const p = this.interview();
    return p !== null && p < INTERVIEW_PASS;
  });

  private limit(t: Trial, n: number): string {
    const text = String(n).replace('.', ',');
    if (t.lowerIsBetter) return `${text} s lub szybciej`;
    return t.id === 'throw'
      ? `${text} m`
      : t.id === 'situps'
        ? `${text} powtórzeń`
        : `${text} odcinków`;
  }

  protected setTrial(id: Trial['id'], e: Event): void {
    const value = (e.target as HTMLInputElement).value;
    this.raw.update((r) => ({ ...r, [id]: value }));
  }

  protected points(e: Event, max: number): number | null {
    const n = number((e.target as HTMLInputElement).value);
    return n === null ? null : Math.min(max, Math.round(n));
  }

  protected toggle(id: string): void {
    this.skills.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }
}
