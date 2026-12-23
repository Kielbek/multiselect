import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { validateQuestions } from '../logic/validation';
import { Category, Question, QuestionPack, SessionMode, Tier } from '../models/question.model';
import { PlanService } from './plan.service';
import { StorageService } from './storage.service';

export interface QuestionFilter {
  tier?: Tier;
  categories?: Category[];
  mode?: SessionMode;
}

export interface ImportSummary {
  name: string;
  added: number;
  errors: string[];
  warnings: string[];
}

const KEY = 'packs';

@Injectable({ providedIn: 'root' })
export class QuestionBankService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly plan = inject(PlanService);

  private readonly base = signal<Question[]>([]);
  readonly packs = signal<QuestionPack[]>([]);
  readonly status = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');

  readonly all = computed(() => [...this.base(), ...this.packs().flatMap((p) => p.questions)]);
  /** Pytania dostępne w obecnym planie. */
  readonly accessible = computed(() => this.filter({ tier: this.plan.tier() }));
  private readonly byId = computed(() => new Map(this.all().map((q) => [q.id, q])));

  private loading: Promise<void> | undefined;

  /** Wczytuje bank raz. Strony z treścią go nie potrzebują, więc nie pobieramy go na starcie. */
  ensure(): Promise<void> {
    return (this.loading ??= this.load());
  }

  async load(): Promise<void> {
    this.status.set('loading');
    try {
      const raw = await firstValueFrom(this.http.get<unknown>('assets/questions.json'));
      const result = validateQuestions(raw);
      if (!result.valid.length) throw new Error('empty bank');
      if (result.errors.length || result.warnings.length)
        console.warn('questions.json:', ...result.errors, ...result.warnings);
      const base = [...result.valid, ...(await this.loadPro(result.valid))];
      this.base.set(base);
      this.packs.set(this.restorePacks(base));
      this.status.set('ready');
    } catch {
      this.status.set('error');
    }
  }

  /** Serwer wydaje pytania PRO tylko z aktywnym planem. Odmowa kończy plan także tutaj. */
  private async loadPro(free: Question[]): Promise<Question[]> {
    if (this.plan.plan().source !== 'purchase') return [];
    try {
      const raw = await firstValueFrom(this.http.get<unknown>('/api/questions'));
      return validateQuestions(raw, free).valid;
    } catch (e) {
      if (!(e instanceof HttpErrorResponse) || (e.status !== 401 && e.status !== 403)) throw e;
      this.plan.applyEntitlement(false, null);
      return [];
    }
  }

  get(id: string): Question | undefined {
    return this.byId().get(id);
  }

  /** `tier: 'free'` zwraca tylko pytania FREE, `tier: 'pro'` całą bazę. */
  filter(f: QuestionFilter): Question[] {
    return this.all().filter(
      (q) =>
        (f.tier !== 'free' || q.tier === 'free') &&
        (!f.categories?.length || f.categories.includes(q.category)) &&
        (!f.mode || !q.modes || q.modes.includes(f.mode)),
    );
  }

  importPack(json: string, fileName: string): ImportSummary {
    const fail = (message: string): ImportSummary => ({
      name: fileName,
      added: 0,
      errors: [message],
      warnings: [],
    });
    let raw: unknown;
    try {
      raw = JSON.parse(json);
    } catch {
      return fail(
        'To nie jest poprawny JSON. Sprawdź, czy plik nie zawiera komentarzy ani tekstu poza nawiasami.',
      );
    }
    const named = (raw as { name?: unknown } | null)?.name;
    const name = typeof named === 'string' && named.trim() ? named.trim() : fileName;
    const id = `pack-${Date.now().toString(36)}`;
    const { valid, errors, warnings } = validateQuestions(raw, this.all(), id);
    if (!valid.length) {
      return {
        name,
        added: 0,
        errors: errors.length ? errors : ['Plik nie zawiera żadnych pytań.'],
        warnings,
      };
    }
    const next = [...this.packs(), { id, name, importedAt: Date.now(), questions: valid }];
    if (!this.storage.write(KEY, next)) {
      return fail('Pamięć przeglądarki jest pełna. Usuń starszą paczkę i spróbuj ponownie.');
    }
    this.packs.set(next);
    return { name, added: valid.length, errors, warnings };
  }

  removePack(id: string): void {
    this.packs.update((packs) => packs.filter((p) => p.id !== id));
    this.storage.write(KEY, this.packs());
  }

  /** Zapisane paczki sprawdzamy ponownie, bo baza podstawowa mogła się zmienić. */
  private restorePacks(base: Question[]): QuestionPack[] {
    const stored = this.storage.read<QuestionPack[]>(KEY, [], Array.isArray);
    const known = [...base];
    const out: QuestionPack[] = [];
    for (const pack of stored) {
      if (!pack || typeof pack.id !== 'string') continue;
      const { valid } = validateQuestions(pack.questions, known, pack.id);
      if (!valid.length) continue;
      known.push(...valid);
      out.push({ ...pack, questions: valid });
    }
    return out;
  }
}
