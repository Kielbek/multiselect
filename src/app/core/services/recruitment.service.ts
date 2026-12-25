import { Injectable, computed, inject, signal } from '@angular/core';
import {
  DOCUMENTS,
  Recruitment,
  STEPS,
  StepId,
  StepState,
  isRecruitment,
  upcoming,
} from '../logic/recruitment';
import { dayKey } from '../logic/study';
import { StorageService } from './storage.service';
import { StudyService } from './study.service';

const KEY = 'recruitment';

/** Etapy naboru kandydata. Zapis zostaje w przeglądarce. */
@Injectable({ providedIn: 'root' })
export class RecruitmentService {
  private readonly storage = inject(StorageService);
  private readonly study = inject(StudyService);
  private readonly state = signal<Recruitment>(
    this.storage.read(KEY, { steps: {}, docs: [] }, isRecruitment),
  );
  private readonly today = signal(dayKey(new Date()));

  readonly steps = computed(() => this.state().steps);
  readonly docs = computed(() => this.state().docs);
  readonly command = computed(() => this.state().command);
  readonly upcoming = computed(() => upcoming(this.state(), this.today()));
  readonly started = computed(
    () => !!this.command() || this.docs().length > 0 || Object.keys(this.state().steps).length > 0,
  );
  readonly passed = computed(
    () => STEPS.filter((s) => this.state().steps[s.id]?.result === 'ok').length,
  );

  refreshDay(): void {
    this.today.set(dayKey(new Date()));
  }

  update(id: StepId, patch: Partial<StepState>): void {
    const next = { ...this.state().steps[id], ...patch };
    for (const k of Object.keys(next) as (keyof StepState)[]) if (!next[k]) delete next[k];
    const steps = { ...this.state().steps, [id]: next };
    if (!Object.keys(next).length) delete steps[id];
    this.save({ ...this.state(), steps });
    if (id === 'knowledge' || id === 'psych') this.syncStudy();
  }

  toggleDoc(id: (typeof DOCUMENTS)[number]['id']): void {
    const docs = this.docs();
    this.save({
      ...this.state(),
      docs: docs.includes(id) ? docs.filter((d) => d !== id) : [...docs, id],
    });
  }

  setCommand(command: string): void {
    this.save({ ...this.state(), command });
  }

  clear(): void {
    this.save({ steps: {}, docs: [] });
  }

  /** Plan nauki ustawia się pod najbliższy z dwóch testów, do których uczy aplikacja. */
  private syncStudy(): void {
    const next = this.upcoming().find((e) => e.step.id === 'knowledge' || e.step.id === 'psych');
    if (next) this.study.setExam(next.date);
  }

  private save(next: Recruitment): void {
    this.state.set(next);
    this.storage.write(KEY, next);
  }
}
