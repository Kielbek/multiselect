import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Command, guidePath } from './commands';

/** Najważniejsze dane jednej komendy. */
@Component({
  selector: 'app-command-card',
  imports: [RouterLink],
  template: `
    @let c = command();
    <p class="text-muted text-sm">{{ c.region }}</p>
    <h2 class="text-3xl">{{ c.city }}</h2>
    <p class="mt-3">{{ c.tip }}</p>
    <dl class="border-line mt-4 border-t">
      <div class="border-line border-b py-3">
        <dt class="text-muted text-sm">Gdzie złożyć dokumenty</dt>
        <dd class="font-semibold">{{ c.place }}</dd>
      </div>
      @if (c.hours.length) {
        <div class="border-line border-b py-3">
          <dt class="text-muted text-sm">Godziny</dt>
          @for (h of c.hours; track h[0]) {
            <dd class="flex justify-between gap-4">
              <span>{{ h[0] }}</span>
              <span class="font-semibold whitespace-nowrap tabular-nums">{{ h[1] }}</span>
            </dd>
          }
        </div>
      }
      @if (c.phone || c.email) {
        <div class="border-line border-b py-3">
          <dt class="text-muted text-sm">Kontakt</dt>
          @if (c.phone) {
            <dd>
              <a [href]="tel()" class="text-accent inline-flex min-h-9 items-center underline">{{
                c.phone
              }}</a>
            </dd>
          }
          @if (c.email) {
            <dd>
              <a
                [href]="'mailto:' + c.email"
                class="text-accent inline-flex min-h-9 items-center break-all underline"
                >{{ c.email }}</a
              >
            </dd>
          }
        </div>
      }
      <div class="border-line flex justify-between gap-4 border-b py-3">
        <dt>
          Środkowy wynik
          @if (c.points; as p) {
            <span class="text-muted block text-sm">{{ p.month }} 2026, najniższy {{ p.low }}</span>
          }
        </dt>
        <dd class="text-right font-semibold">
          {{ c.points ? c.points.median + ' pkt' : 'Brak listy' }}
        </dd>
      </div>
      <div class="border-line flex justify-between gap-4 border-b py-3">
        <dt>Dodatek do mieszkania</dt>
        <dd class="font-semibold whitespace-nowrap">{{ c.housing }} zł</dd>
      </div>
    </dl>
    <a [routerLink]="path()" class="btn btn-primary mt-5 w-full">Cały poradnik: {{ c.city }}</a>
  `,
})
export class CommandCardComponent {
  readonly command = input.required<Command>();
  protected readonly path = computed(() => guidePath(this.command()));
  protected readonly tel = computed(() => `tel:+48${this.command().phone?.replace(/\s/g, '')}`);
}
