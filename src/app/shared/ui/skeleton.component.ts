import { Component, input } from '@angular/core';

export type SkeletonKind = 'dashboard' | 'question' | 'form' | 'list' | 'report';

/** Szkielet w układzie docelowego widoku, żeby treść nie przeskakiwała po wczytaniu. */
@Component({
  selector: 'app-skeleton',
  host: { class: 'skeleton block', role: 'status' },
  template: `
    <span class="sr-only">Wczytuję…</span>
    <div aria-hidden="true">
      @switch (kind()) {
        @case ('dashboard') {
          <div class="page space-y-5">
            <div class="sk h-8 w-36"></div>
            <div class="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="panel p-4! sm:p-5!">
                  <div class="sk h-4 w-20"></div>
                  <div class="sk mt-3 h-7 w-12"></div>
                  <div class="sk mt-2 h-4 w-24 max-w-full"></div>
                </div>
              }
            </div>
            <div class="panel grid gap-8 lg:grid-cols-5">
              <div class="lg:col-span-3">
                <div class="sk h-7 w-52"></div>
                <div class="sk mt-4 h-4 w-64"></div>
                <div class="sk mt-6 h-11 w-full sm:w-40"></div>
                <div class="sk mt-7 h-11 w-44"></div>
              </div>
              <div class="space-y-5 lg:col-span-2">
                <div class="sk h-5 w-40"></div>
                @for (i of [1, 2, 3]; track i) {
                  <div>
                    <div class="sk h-4 w-32"></div>
                    <div class="sk mt-2 h-2"></div>
                  </div>
                }
              </div>
            </div>
            <div class="panel">
              <div class="sk h-6 w-48"></div>
              <div class="sk mt-5 h-44"></div>
            </div>
          </div>
        }
        @case ('question') {
          <div class="mx-auto max-w-3xl px-4 py-5 sm:px-6">
            <div class="flex justify-between">
              <div class="sk h-6 w-36"></div>
              <div class="sk h-11 w-24"></div>
            </div>
            <div class="sk mt-5 h-1"></div>
            <div class="sk mt-20 h-7 w-4/5"></div>
            <div class="sk mt-3 h-7 w-1/2"></div>
            <div class="mt-8 space-y-2.5">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="sk h-13"></div>
              }
            </div>
          </div>
        }
        @default {
          <div class="page max-w-4xl">
            <div class="sk h-8 w-56"></div>
            <div class="sk mt-4 h-4 w-full max-w-md"></div>
            @if (kind() === 'report') {
              <div class="mt-6 grid gap-5 sm:grid-cols-3">
                @for (i of [1, 2, 3]; track i) {
                  <div class="sk h-20"></div>
                }
              </div>
            }
            <div class="panel mt-6 py-1!">
              @for (i of [1, 2, 3, 4, 5]; track i) {
                <div class="border-line flex items-center gap-4 border-b py-4 last:border-0">
                  @if (kind() === 'form') {
                    <div class="sk size-5 shrink-0"></div>
                  }
                  <div class="flex-1">
                    <div class="sk h-4 w-3/4"></div>
                    <div class="sk mt-2.5 h-3 w-1/3"></div>
                  </div>
                </div>
              }
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class SkeletonComponent {
  readonly kind = input.required<SkeletonKind>();
}
