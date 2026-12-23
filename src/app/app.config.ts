import { provideHttpClient } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { BillingService } from './core/services/billing.service';
import { QuestionBankService } from './core/services/question-bank.service';
import { TestEngineService } from './core/services/test-engine.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    // Bank musi być gotowy przed strażnikami tras, bo od niego zależy przywrócenie sesji.
    provideAppInitializer(async () => {
      const bank = inject(QuestionBankService);
      const engine = inject(TestEngineService);
      void inject(BillingService).refreshEntitlement();
      await bank.load();
      if (bank.status() === 'ready') engine.restore();
    }),
  ],
};
