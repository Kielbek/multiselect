import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { StudyState, isStudy } from '../logic/study-state';
import { AccountService } from './account.service';
import { StorageService } from './storage.service';
import { StudyService } from './study.service';

interface Remote {
  id: string | null;
  version: number;
  data: StudyState | null;
}
/** Zapis na koncie, z którym połączono postęp w tej przeglądarce. */
const KEY = 'syncId';
const DELAY = 1500;

/**
 * Postęp nauki na koncie, tylko na życzenie. Wysyła powtórki, dni nauki i datę testu.
 * Odpowiedzi na pytania o cechy, raporty i etapy rekrutacji nigdy nie opuszczają przeglądarki.
 */
@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly http = inject(HttpClient);
  private readonly account = inject(AccountService);
  private readonly study = inject(StudyService);
  private readonly storage = inject(StorageService);

  readonly enabled = computed(() => this.account.user()?.sync === true);
  readonly state = signal<'idle' | 'saving' | 'saved' | 'error'>('idle');
  private last = '';
  private running: Promise<void> | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const doc = inject(DOCUMENT);
    effect(() => {
      const text = JSON.stringify(this.study.snapshot());
      if (!this.enabled() || text === this.last) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => untracked(() => void this.sync()), DELAY);
    });
    // Także przy chowaniu karty, żeby drugie urządzenie dostało ostatnią sesję.
    const again = () => {
      if (this.enabled()) void this.sync();
    };
    doc.addEventListener('visibilitychange', again);
    doc.defaultView?.addEventListener('online', again);
  }

  /** Przy starcie treningu. Nie czekamy, bo nauka nie może zależeć od sieci. */
  start(): void {
    if (this.enabled() && this.state() === 'idle') void this.sync();
  }

  async enable(): Promise<string | null> {
    await this.running;
    this.storage.remove(KEY);
    await this.sync(true);
    if (this.state() === 'error') return 'Nie udało się zapisać postępu. Spróbuj ponownie.';
    await this.account.refresh();
    return null;
  }

  async disable(): Promise<string | null> {
    clearTimeout(this.timer);
    await this.running;
    const error = await this.account.stopSync();
    if (error) return error;
    this.storage.remove(KEY);
    this.last = '';
    this.state.set('idle');
    return null;
  }

  /** Tylko `create`, czyli kliknięcie, może założyć zapis na koncie. */
  private sync(create = false): Promise<void> {
    return (this.running ??= this.run(create).finally(() => (this.running = undefined)));
  }

  private async run(create: boolean): Promise<void> {
    this.state.set('saving');
    try {
      let remote = await firstValueFrom(this.http.get<Remote>('/api/progress'));
      if (!create && !remote.id) {
        // Zapis wyłączono, tutaj albo na innym urządzeniu. Nie wolno go po cichu włączyć.
        this.storage.remove(KEY);
        this.last = '';
        await this.account.refresh();
        this.state.set('idle');
        return;
      }
      for (let i = 0; i < 4; i++) {
        this.adopt(remote);
        const mine = JSON.stringify(this.study.snapshot());
        if (remote.data && mine === JSON.stringify(remote.data)) {
          this.last = mine;
          this.state.set('saved');
          return;
        }
        const next = await this.push(mine, remote.version);
        if (next.data) {
          remote = next;
          continue;
        }
        this.storage.write(KEY, next.id);
        this.last = mine;
        this.state.set('saved');
        return;
      }
      throw new Error('konflikt zapisu');
    } catch (e) {
      console.warn('sync', e);
      this.state.set('error');
    }
  }

  private adopt({ id, data }: Remote): void {
    if (!id || !isStudy(data)) return;
    const known = this.storage.read<string | null>(KEY, null);
    // Postęp innej osoby z tego samego komputera nie może trafić na to konto.
    if (known && known !== id) this.study.replace(data);
    else this.study.merge(data);
    this.storage.write(KEY, id);
  }

  /** Zwraca nową wersję, a przy konflikcie (409) aktualny stan z serwera. */
  private async push(data: string, version: number): Promise<Remote> {
    try {
      const body = `{"version":${version},"data":${data}}`;
      const saved = await firstValueFrom(
        this.http.post<{ id: string; version: number }>('/api/progress', body, {
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      return { ...saved, data: null };
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 409 && e.error?.data) return e.error;
      throw e;
    }
  }
}
