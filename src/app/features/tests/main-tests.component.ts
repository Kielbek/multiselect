import { Component, inject } from '@angular/core';
import { SessionLauncherService } from '../../core/services/session-launcher.service';
import { SceneComponent } from '../../shared/ui/scene.component';

/** Dwa główne testy z naboru, każdy z jednym przyciskiem startu. */
@Component({
  selector: 'app-main-tests',
  imports: [SceneComponent],
  host: { class: 'grid gap-5 md:grid-cols-2' },
  template: `
    @for (t of tests; track t.preset) {
      <section class="panel flex flex-col overflow-hidden p-0!" [attr.aria-labelledby]="t.preset">
        <app-scene class="block h-28 sm:h-36" [name]="t.art" />
        <div class="flex flex-1 flex-col p-5 sm:p-6">
          <h2 [id]="t.preset" class="text-xl">{{ t.title }}</h2>
          <p class="mt-1 font-semibold">{{ t.size }}</p>
          <p class="text-muted mt-2 mb-5">{{ t.text }}</p>
          <button
            type="button"
            class="btn btn-primary mt-auto min-h-12 w-full text-base"
            [attr.aria-label]="'Zacznij test: ' + t.title"
            (click)="launcher.free(t.preset)"
          >
            Zacznij test
          </button>
        </div>
      </section>
    }
  `,
})
export class MainTestsComponent {
  protected readonly launcher = inject(SessionLauncherService);
  protected readonly tests = [
    {
      preset: 'diagnostic',
      art: 'psycholog',
      title: 'Próbny test MultiSelect',
      size: '24 zadania, około 9 minut',
      text: 'Pytania o charakter, język, logika i figury. Na końcu dostajesz raport.',
    },
    {
      preset: 'knowledge-exam',
      art: 'wiedza',
      title: 'Próbny test wiedzy',
      size: '40 pytań, 40 minut',
      text: 'Pytania o Policji i przepisach, z takim samym czasem jak w naborze.',
    },
  ] as const;
}
