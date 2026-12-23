import { Injectable, computed, inject, signal } from '@angular/core';
import { trainingLevels, weakCategories } from '../logic/scoring';
import { Attempt } from '../models/question.model';
import { StorageService } from './storage.service';

const MAX_ATTEMPTS = 20;
const RECENT = 5;
const isIdList = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isAttemptList = (v: unknown) =>
  Array.isArray(v) &&
  v.every(
    (a) =>
      typeof a?.id === 'string' && Array.isArray(a?.report?.profile) && Array.isArray(a?.answers),
  );

/** Historia podejść, pytania oznaczone „Do powtórki” i lista błędów. */
@Injectable({ providedIn: 'root' })
export class HistoryService {
  private readonly storage = inject(StorageService);

  /** Od najnowszego. */
  readonly attempts = signal<Attempt[]>(this.storage.read('history', [], isAttemptList));
  readonly flagged = signal<string[]>(this.storage.read('flagged', [], isIdList));
  readonly mistakes = signal<string[]>(this.storage.read('mistakes', [], isIdList));

  readonly levels = computed(() => trainingLevels(this.attempts().slice(0, RECENT)));
  readonly weak = computed(() => weakCategories(this.levels()));
  readonly reviewIds = computed(() => [...new Set([...this.flagged(), ...this.mistakes()])]);

  attempt(id: string): Attempt | undefined {
    return this.attempts().find((a) => a.id === id);
  }

  /** `wrong` trafia na listę błędów, `resolved` z niej znika. */
  record(attempt: Attempt, wrong: string[], resolved: string[]): void {
    this.attempts.update((list) => [attempt, ...list].slice(0, MAX_ATTEMPTS));
    this.mistakes.update((list) => [
      ...new Set([...list.filter((id) => !resolved.includes(id)), ...wrong]),
    ]);
    this.storage.write('history', this.attempts());
    this.storage.write('mistakes', this.mistakes());
  }

  toggleFlag(id: string): void {
    this.flagged.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
    this.storage.write('flagged', this.flagged());
  }

  dismissMistake(id: string): void {
    this.mistakes.update((list) => list.filter((x) => x !== id));
    this.storage.write('mistakes', this.mistakes());
  }

  clear(): void {
    this.attempts.set([]);
    this.flagged.set([]);
    this.mistakes.set([]);
    for (const key of ['history', 'flagged', 'mistakes']) this.storage.remove(key);
  }
}
