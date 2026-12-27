import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reminder } from '../../core/services/account.service';
import { ReminderService } from '../../core/services/reminder.service';
import { SelectComponent, SelectOption } from '../../shared/ui/select.component';

@Component({
  selector: 'app-reminders',
  host: { class: 'block' },
  imports: [DatePipe, RouterLink, SelectComponent],
  template: `
    <section id="przypomnienia" class="panel" aria-labelledby="reminders">
      <h2 id="reminders" class="text-lg">Przypomnienia o nauce</h2>
      <p class="text-muted mt-1">
        Wyślemy maila w wybrane dni.
        @if (service.exam(); as exam) {
          Ostatni przyjdzie dzień przed testem ({{ exam | date: 'dd.MM.yyyy' }}).
        } @else {
          Skończą się po 90 dniach albo przed testem, jeśli
          <a routerLink="/pulpit" class="text-accent underline">podasz jego datę</a>.
        }
      </p>
      <div class="mt-4 flex flex-wrap items-end gap-3">
        <app-select
          class="flex flex-col gap-1 text-sm"
          label="Dni"
          [options]="freqs"
          [value]="freq()"
          (changed)="freq.set($event)"
        />
        <app-select
          class="flex flex-col gap-1 text-sm"
          label="Godzina"
          [options]="hours"
          [value]="hour()"
          (changed)="hour.set($event)"
        />
        @if (service.current(); as c) {
          @if (c.freq !== freq() || c.hour !== hour()) {
            <button
              type="button"
              class="btn btn-primary"
              [disabled]="busy()"
              (click)="save(freq())"
            >
              Zapisz zmianę
            </button>
          }
          <button type="button" class="btn" [disabled]="busy()" (click)="save(null)">
            Wyłącz przypomnienia
          </button>
        } @else {
          <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="save(freq())">
            Włącz przypomnienia
          </button>
        }
      </div>
      <p class="mt-3 text-sm" role="status">
        @if (service.current()) {
          Przypomnienia są włączone.
        }
      </p>
      @if (error(); as text) {
        <p role="alert" class="text-bad text-sm">{{ text }}</p>
      }
    </section>
  `,
})
export class RemindersComponent {
  protected readonly service = inject(ReminderService);
  protected readonly freqs: SelectOption<Reminder['freq']>[] = [
    { value: 'daily', label: 'Codziennie' },
    { value: 'workdays', label: 'Od poniedziałku do piątku' },
    { value: 'three', label: 'Poniedziałek, środa, piątek' },
  ];
  protected readonly hours = [7, 12, 17, 20].map((h) => ({ value: h, label: `${h}:00` }));
  protected readonly freq = signal<Reminder['freq']>('daily');
  protected readonly hour = signal(17);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const c = this.service.current();
      if (!c) return;
      this.freq.set(c.freq);
      this.hour.set(c.hour);
    });
  }

  protected async save(freq: Reminder['freq'] | null): Promise<void> {
    this.busy.set(true);
    this.error.set(await this.service.save(freq, this.hour()));
    this.busy.set(false);
  }
}
