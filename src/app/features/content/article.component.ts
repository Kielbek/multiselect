import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { Article, SECTIONS, SectionKey, Inline } from './content';
import { SceneComponent } from '../../shared/ui/scene.component';
import { RichTextComponent } from './rich-text.component';
import { TryQuestionComponent } from './try-question.component';

const CTA = {
  diagnostic: {
    text: 'Sprawdź, od czego zacząć. 24 pytania na czas.',
    button: 'Zrób próbny test MultiSelect',
  },
  'mini-verbal': {
    text: '10 zadań językowych z wyjaśnieniem.',
    button: 'Ćwicz zadania językowe',
  },
  'mini-figural': {
    text: '10 zadań z figurami i wyjaśnieniem.',
    button: 'Ćwicz zadania graficzne',
  },
  'knowledge-exam': {
    text: 'Próbny test wiedzy: 40 pytań w 40 minut.',
    button: 'Zacznij próbny test',
  },
  'mini-knowledge': {
    text: '10 pytań z testu wiedzy, każde z podstawą prawną.',
    button: 'Ćwicz test wiedzy',
  },
  'pair-preview': {
    text: 'Zobacz, jak test porównuje odpowiedzi.',
    button: 'Zobacz pary kontrolne',
  },
};

@Component({
  selector: 'app-article',
  imports: [DatePipe, RouterLink, RichTextComponent, SceneComponent, TryQuestionComponent],
  template: `
    <div class="page grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,42rem)_1fr]">
      <article class="min-w-0 text-[1.0625rem] leading-relaxed">
        <nav aria-label="Okruszki" class="text-muted text-sm">
          <a routerLink="/" class="hover:text-ink inline-flex min-h-11 items-center underline"
            >Start</a
          >
          <span aria-hidden="true"> / </span>
          <a
            [routerLink]="parent().path"
            class="hover:text-ink inline-flex min-h-11 items-center underline"
            >{{ parent().name }}</a
          >
        </nav>
        <h1 class="mt-2 text-4xl leading-none sm:text-5xl">{{ article().title }}</h1>
        <p class="text-muted mt-3 text-sm">
          <a routerLink="/o-nas" class="hover:text-ink underline">Redakcja KursDoPolicji.pl</a> ·
          aktualizacja {{ article().updated | date: 'dd.MM.yyyy' }} · {{ article().minutes }} min
          czytania
          @if (article().sources.length; as n) {
            ·
            <a [routerLink]="[]" fragment="sources" class="hover:text-ink underline"
              >źródła: {{ n }}</a
            >
          }
        </p>
        <app-scene class="mt-6 h-40 overflow-hidden rounded-lg sm:h-52" [name]="article().art" />

        @if (toc().length > 3) {
          <nav class="border-line mt-6 border-y py-4 text-base" aria-labelledby="toc">
            <h2 id="toc" class="text-base">W tym poradniku</h2>
            <ul class="mt-1 gap-x-8 sm:columns-2">
              @for (h of toc(); track h.id) {
                <li class="break-inside-avoid">
                  <a
                    [routerLink]="[]"
                    [fragment]="h.id"
                    class="hover:text-accent inline-block py-1.5 underline"
                    >{{ h.text }}</a
                  >
                </li>
              }
            </ul>
          </nav>
        }

        @for (b of article().blocks; track $index) {
          @switch (b.k) {
            @case ('h2') {
              <h2 [id]="b.id" class="mt-10 scroll-mt-20 text-xl">{{ b.text }}</h2>
            }
            @case ('h3') {
              <h3 class="mt-8 text-lg">{{ b.text }}</h3>
            }
            @case ('art') {
              <app-scene
                class="mt-3 h-52 overflow-hidden rounded-lg sm:h-64"
                [name]="b.name"
                [alt]="b.alt"
              />
            }
            @case ('p') {
              <p class="mt-4"><app-rich [nodes]="b.text" /></p>
            }
            @case ('note') {
              <p class="bg-accent-soft mt-5 rounded-md p-4">
                <app-rich [nodes]="b.text" />
              </p>
            }
            @case ('ul') {
              <ul class="mt-4 list-disc space-y-2 pl-5">
                @for (i of b.items; track $index) {
                  <li><app-rich [nodes]="i" /></li>
                }
              </ul>
            }
            @case ('ol') {
              <ol class="mt-4 list-decimal space-y-3 pl-6">
                @for (i of b.items; track $index) {
                  <li><app-rich [nodes]="i" /></li>
                }
              </ol>
            }
            @case ('table') {
              <div
                class="relative mt-5 overflow-x-auto"
                tabindex="0"
                role="region"
                aria-label="Tabela"
              >
                <table class="w-full text-left text-base" [class.stack]="b.head.length > 2">
                  <thead>
                    <tr class="border-line border-b">
                      @for (c of b.head; track $index) {
                        <th scope="col" class="py-2 pr-4 align-bottom font-semibold">
                          <app-rich [nodes]="c" />
                        </th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (r of b.rows; track $index) {
                      <tr class="border-line border-b">
                        @for (c of r; track $index) {
                          <td
                            class="py-2.5 pr-4 align-top tabular-nums"
                            [attr.data-l]="plain(b.head[$index])"
                          >
                            <app-rich [nodes]="c" />
                          </td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
            @case ('question') {
              <app-try-question
                class="border-line bg-page mt-5 rounded-md border p-4 sm:p-5"
                [q]="b.q"
              />
            }
            @case ('questions') {
              @for (q of b.items; track q.text) {
                <div class="border-line mt-5 rounded-md border p-4 sm:p-5">
                  <p class="font-semibold">{{ q.text }}</p>
                  <ol class="mt-3 list-[upper-alpha] space-y-1.5 pl-6">
                    @for (o of q.options; track o) {
                      <li>{{ o }}</li>
                    }
                  </ol>
                  <details class="mt-3">
                    <summary class="text-accent w-fit cursor-pointer py-2 font-medium">
                      Pokaż odpowiedź
                    </summary>
                    <p class="mt-1">
                      <strong class="text-good"
                        >{{ 'ABCD'[q.correct] }}. {{ q.options[q.correct] }}.</strong
                      >
                      {{ q.why }}
                    </p>
                  </details>
                </div>
              }
            }
          }
        }

        @if (article().sources.length) {
          <section class="border-line mt-12 border-t pt-6 text-sm" aria-labelledby="sources">
            <h2 id="sources" class="scroll-mt-20 text-base">Źródła</h2>
            <ol class="mt-3 list-decimal space-y-2 pl-6">
              @for (s of article().sources; track s.url) {
                <li [id]="'zrodlo-' + ($index + 1)" class="scroll-mt-20 break-words">
                  <a [href]="s.url" target="_blank" rel="noopener" class="text-accent underline">{{
                    s.name
                  }}</a>
                </li>
              }
            </ol>
          </section>
          <section class="bg-page border-line mt-8 rounded-md border p-5 text-sm">
            <h2 class="text-base">Kto to przygotował</h2>
            <p class="mt-2">
              Redakcja KursDoPolicji.pl, niezależnie od Policji. Fakty bierzemy z przepisów i
              materiałów Policji podanych wyżej. Ostatnia aktualizacja tekstu:
              {{ article().updated | date: 'dd.MM.yyyy' }}.
            </p>
            <p class="mt-2">
              Zasady naboru się zmieniają. Przed złożeniem dokumentów sprawdź ogłoszenie swojej
              jednostki.
            </p>
            <a routerLink="/o-nas" class="text-accent mt-1 mr-4 inline-block py-2 underline"
              >Jak pracujemy i skąd bierzemy fakty</a
            >
            <a routerLink="/kontakt" class="text-accent inline-block py-2 underline">Zgłoś błąd</a>
          </section>
        }
      </article>

      <aside class="space-y-5 lg:sticky lg:top-22">
        <div class="block-lead">
          <h2 class="text-lg">{{ cta().text }}</h2>
          <p class="text-muted mt-2 text-sm">Bez konta. Wyniki zostają w Twojej przeglądarce.</p>
          <button
            type="button"
            class="btn btn-primary mt-5 w-full"
            (click)="launcher.free(preset())"
          >
            {{ cta().button }}
          </button>
        </div>
        <nav aria-labelledby="more" class="panel">
          <h2 id="more" class="text-lg">Czytaj dalej</h2>
          <ul class="divide-line mt-1 divide-y">
            @for (a of more(); track a.path) {
              <li>
                <a [routerLink]="a.path" class="hover:text-accent block py-3 hover:underline">{{
                  a.title
                }}</a>
              </li>
            }
          </ul>
          @if (article().topic === 'miasta') {
            <a routerLink="/nabor-do-policji-wojewodztwa" class="btn mt-3 w-full"
              >Inne miasta na mapie</a
            >
          }
          @if (article().topic === 'kariera') {
            <a routerLink="/quiz-stanowiska-w-policji" class="btn mt-3 w-full"
              >Quiz: co do Ciebie pasuje?</a
            >
          }
        </nav>
      </aside>
    </div>
  `,
})
export class ArticleComponent {
  /** Nagłówek kolumny jako etykieta wiersza na telefonie. */
  protected plain = (nodes: Inline[]) => nodes.map((n) => n.t ?? '').join('');

  /** Z danych trasy. */
  readonly article = input.required<Article>();
  readonly section = input.required<SectionKey>();
  protected readonly launcher = inject(SessionLauncherService);

  protected readonly parent = computed(() => SECTIONS[this.section()]);
  protected readonly preset = computed(() => this.article().cta ?? 'diagnostic');
  protected readonly cta = computed(() => CTA[this.preset()]);
  protected readonly toc = computed(() => this.article().blocks.filter((b) => b.k === 'h2'));
  protected readonly more = computed(() => {
    const { items } = this.parent();
    const at = items.findIndex((a) => a.path === this.article().path);
    const next = [...items.slice(at + 1), ...items.slice(0, at)];
    // Najpierw ten sam dział, bo tam jest dalszy ciąg tematu.
    const near = next.filter((a) => a.topic === this.article().topic);
    return [...near, ...next.filter((a) => !near.includes(a))].slice(0, 5);
  });
}
