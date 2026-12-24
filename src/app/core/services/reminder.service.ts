import { Injectable, computed, inject } from '@angular/core';
import { AccountService, Reminder } from './account.service';
import { StudyService } from './study.service';

/** Przypomnienia mailem. Serwer zna tylko dni, godzinę i datę testu, nie zna postępu. */
@Injectable({ providedIn: 'root' })
export class ReminderService {
  private readonly account = inject(AccountService);
  private readonly study = inject(StudyService);

  readonly current = computed(() => this.account.user()?.reminder ?? null);
  /** Miniony albo dzisiejszy test nie ma już znaczenia dla przypomnień. */
  readonly exam = computed(() => ((this.study.daysLeft() ?? 0) > 0 ? this.study.exam() : null));
  /** Data testu zmieniła się w przeglądarce po zapisaniu przypomnień. */
  readonly outdated = computed(() => {
    const r = this.current();
    return !!r && r.exam !== this.exam();
  });

  save(freq: Reminder['freq'] | null, hour: number): Promise<string | null> {
    return this.account.saveReminder(freq && { freq, hour, exam: this.exam() });
  }
  /** Przenosi nową datę testu do już włączonych przypomnień. */
  async sync(): Promise<void> {
    const r = this.current();
    if (r && this.outdated()) await this.save(r.freq, r.hour);
  }
}
