import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/config/site.config';
import { LEGAL_DATE, LegalBlock, LegalDoc, inline } from '../../core/legal/legal';

@Component({
  selector: 'app-legal',
  imports: [RouterLink],
  template: `
    <div class="page max-w-3xl">
      <article class="leading-relaxed">
        <h1 class="text-3xl leading-tight sm:text-4xl">{{ doc().title }}</h1>
        <p class="text-muted mt-2 text-sm">Obowiązuje od {{ date }}</p>
        @if (!ready) {
          <p class="bg-warn-soft text-warn mt-5 rounded-md p-4">
            To projekt. Brakuje w nim danych właściciela serwisu, dlatego sprzedaż jest wyłączona.
          </p>
        }
        <p class="mt-5 text-lg">
          @for (p of inline(doc().lead); track $index) {
            {{ p.text }}
          }
        </p>
        <nav class="border-line mt-6 border-y py-4 print:hidden" aria-labelledby="spis">
          <h2 id="spis" class="text-base">Spis treści</h2>
          <ol class="mt-1 list-decimal gap-x-8 pl-6 sm:columns-2">
            @for (s of doc().sections; track s.id) {
              <li class="break-inside-avoid">
                <a
                  [routerLink]="[]"
                  [fragment]="s.id"
                  class="hover:text-accent inline-block py-1.5 underline"
                  >{{ s.title }}</a
                >
              </li>
            }
          </ol>
        </nav>
        @for (s of doc().sections; track s.id; let i = $index) {
          <section class="mt-9">
            <h2 [id]="s.id" class="scroll-mt-20 text-xl">{{ i + 1 }}. {{ s.title }}</h2>
            @for (b of s.blocks; track $index) {
              @if (text(b); as t) {
                <p class="mt-3">
                  @for (p of inline(t); track $index) {
                    @if (p.path) {
                      <a [routerLink]="p.path" class="text-accent underline">{{ p.text }}</a>
                    } @else {
                      <span>{{ p.text }}</span>
                    }
                  }
                </p>
              } @else if (list(b); as items) {
                <ul class="mt-3 list-disc space-y-2 pl-5">
                  @for (item of items; track $index) {
                    <li>
                      @for (p of inline(item); track $index) {
                        @if (p.path) {
                          <a [routerLink]="p.path" class="text-accent underline">{{ p.text }}</a>
                        } @else {
                          <span>{{ p.text }}</span>
                        }
                      }
                    </li>
                  }
                </ul>
              } @else if (rows(b); as pairs) {
                <dl class="divide-line border-line mt-4 divide-y border-y">
                  @for (r of pairs; track r[0]) {
                    <div class="gap-6 py-3 sm:grid sm:grid-cols-[13rem_1fr]">
                      <dt class="font-semibold wrap-anywhere">{{ r[0] }}</dt>
                      <dd class="mt-1 wrap-anywhere sm:mt-0">
                        @for (p of inline(r[1]); track $index) {
                          @if (p.path) {
                            <a [routerLink]="p.path" class="text-accent underline">{{ p.text }}</a>
                          } @else {
                            <span>{{ p.text }}</span>
                          }
                        }
                      </dd>
                    </div>
                  }
                </dl>
              }
            }
          </section>
        }
        <button type="button" class="btn mt-10 print:hidden" (click)="print()">
          Drukuj lub zapisz PDF
        </button>
      </article>
    </div>
  `,
})
export class LegalComponent {
  readonly doc = input.required<LegalDoc>();
  protected readonly date = LEGAL_DATE;
  protected readonly ready = !!(SITE.operator && SITE.email);
  protected readonly inline = inline;
  protected readonly text = (b: LegalBlock) => (typeof b === 'string' ? b : null);
  protected readonly list = (b: LegalBlock) => (Array.isArray(b) ? b : null);
  protected readonly rows = (b: LegalBlock) =>
    typeof b === 'object' && !Array.isArray(b) ? b.rows : null;
  protected print(): void {
    window.print();
  }
}
