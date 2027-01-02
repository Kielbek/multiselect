import { Routes } from '@angular/router';
import {
  activeSessionGuard,
  bankGuard,
  featureGuard,
  leaveExamGuard,
} from './core/guards/plan.guard';
import { Seo } from './core/services/seo.strategy';

const seo = (
  title: string,
  description: string,
  name?: string,
  path?: string,
  image?: string,
): { seo: Seo } => ({
  seo: { title, description, image, trail: name && path ? [{ name, path }] : [] },
});

/** Trening: tylko w przeglądarce, poza wynikami wyszukiwania. */
const APP_ROUTES: Routes = [
  {
    path: 'trening-zdarzenia',
    title: 'Pamięć zdarzeń',
    loadComponent: () =>
      import('./features/dashboard/incident.component').then((m) => m.IncidentComponent),
  },
  {
    path: 'trening-wzrokowy',
    title: 'Trening wzrokowy',
    loadComponent: () =>
      import('./features/dashboard/visual.component').then((m) => m.VisualComponent),
  },
  {
    path: 'pulpit',
    title: 'Pulpit',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'trening',
    title: 'Własny trening',
    canActivate: [featureGuard('fullBank')],
    loadComponent: () =>
      import('./features/exam-runner/session-setup.component').then((m) => m.SessionSetupComponent),
  },
  {
    path: 'sesja',
    title: 'Sesja',
    canActivate: [activeSessionGuard],
    canDeactivate: [leaveExamGuard],
    loadComponent: () =>
      import('./features/exam-runner/exam-runner.component').then((m) => m.ExamRunnerComponent),
  },
  {
    path: 'powtorki',
    title: 'Do powtórki',
    loadComponent: () =>
      import('./features/exam-runner/review-list.component').then((m) => m.ReviewListComponent),
  },
  {
    path: 'raport/:id',
    title: 'Raport',
    loadComponent: () =>
      import('./features/report/report.component').then((m) => m.ReportComponent),
  },
  {
    path: 'rozmowa',
    title: 'Przygotowanie do rozmowy',
    canActivate: [featureGuard('interviewPrep')],
    loadComponent: () =>
      import('./features/interview-prep/interview-prep.component').then(
        (m) => m.InterviewPrepComponent,
      ),
  },
  {
    path: 'baza',
    title: 'Baza pytań',
    loadComponent: () =>
      import('./features/question-bank/question-bank.component').then(
        (m) => m.QuestionBankComponent,
      ),
  },
];

const notFound = () =>
  import('./features/landing/not-found.component').then((m) => m.NotFoundComponent);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    data: seo(
      'Testy do Policji i MultiSelect: trening online',
      'Darmowy trening do testu wiedzy i badania psychologicznego MultiSelect w Policji. Zadania z rozwiązaniami, kalkulator punktów i poradniki ze źródłami.',
    ),
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: 'testy',
    data: seo(
      'Test MultiSelect online i test wiedzy do Policji',
      'Zrób próbny test MultiSelect albo próbny test wiedzy do Policji. Za darmo, na czas i bez zakładania konta. Autorskie zadania z wyjaśnieniami.',
      'Testy',
      '/testy',
    ),
    loadComponent: () => import('./features/tests/tests.component').then((m) => m.TestsComponent),
  },
  {
    path: 'poradniki',
    loadChildren: () => import('./features/content/content.routes').then((m) => m.GUIDE_ROUTES),
  },
  {
    path: 'jednostki',
    loadChildren: () => import('./features/content/content.routes').then((m) => m.UNIT_ROUTES),
  },
  {
    path: 'kalkulator-punktow-policja',
    data: seo(
      'Kalkulator punktów do Policji: test sprawności i ranking',
      'Wpisz wyniki czterech prób i sprawdź, ile to punktów. Kalkulator liczy też test wiedzy, rozmowę i punkty za wykształcenie. Z tabelą norm.',
      'Kalkulator punktów',
      '/kalkulator-punktow-policja',
      '/og/kalkulator-punktow-policja.png',
    ),
    loadComponent: () =>
      import('./features/tools/calculator.component').then((m) => m.CalculatorComponent),
  },
  {
    path: 'nabor-do-policji-wojewodztwa',
    data: seo(
      'Nabór do Policji w Twoim województwie: mapa komend',
      'Wybierz województwo na mapie i zobacz, gdzie złożyć dokumenty do Policji, w jakich godzinach, ile punktów mieli kandydaci i jaki jest dodatek do mieszkania.',
      'Mapa komend',
      '/nabor-do-policji-wojewodztwa',
      '/og/nabor-do-policji-wojewodztwa.png',
    ),
    loadComponent: () =>
      import('./features/tools/commands.component').then((m) => m.CommandsComponent),
  },
  {
    path: 'quiz-stanowiska-w-policji',
    data: seo(
      'Quiz: które stanowisko w Policji do Ciebie pasuje?',
      'Dziewięć pytań i wynik: dzielnicowy, drogówka, przewodnik psa, służba kryminalna, technik albo oddział prewencji. Z wymaganiami i drogą do celu.',
      'Quiz o stanowiskach',
      '/quiz-stanowiska-w-policji',
      '/og/quiz-stanowiska-w-policji.png',
    ),
    loadComponent: () => import('./features/tools/quiz.component').then((m) => m.QuizComponent),
  },
  {
    path: 'cennik',
    data: seo(
      'Cennik: plan darmowy i PRO',
      'Porównaj darmowy trening z planem PRO: liczba pytań, symulacja na czas, raport par kontrolnych i próbna rozmowa kwalifikacyjna.',
      'Cennik',
      '/cennik',
    ),
    loadComponent: () =>
      import('./features/landing/pricing.component').then((m) => m.PricingComponent),
  },
  {
    path: 'pomoc',
    data: seo(
      'Pomoc: logowanie, płatność i nauka',
      'Nie pamiętasz hasła, PRO się nie włączyło albo znikły wyniki? Odpowiedzi na najczęstsze pytania o KursDoPolicji.pl i kontakt.',
      'Pomoc',
      '/pomoc',
    ),
    loadComponent: () => import('./features/landing/help.component').then((m) => m.HelpComponent),
  },
  {
    path: 'kontakt',
    data: seo(
      'Kontakt',
      'Napisz do KursDoPolicji.pl w sprawie konta, płatności, reklamacji, danych albo błędu w pytaniu. Sprawdź też gotowe odpowiedzi.',
      'Kontakt',
      '/kontakt',
    ),
    loadComponent: () =>
      import('./features/landing/contact.component').then((m) => m.ContactComponent),
  },
  {
    path: 'o-nas',
    data: seo(
      'O nas: jak powstają poradniki',
      'Kto przygotowuje poradniki KursDoPolicji.pl, z jakich źródeł korzystamy, jak sprawdzamy fakty i czego nie robimy.',
      'O nas',
      '/o-nas',
    ),
    loadComponent: () => import('./features/landing/about.component').then((m) => m.AboutComponent),
  },
  {
    path: 'metodologia',
    data: seo(
      'Metodologia i źródła',
      'Skąd pochodzą zadania, jak liczymy spójność odpowiedzi i czego nie wiadomo o teście MultiSelect-R. Lista oficjalnych źródeł.',
      'Metodologia i źródła',
      '/metodologia',
    ),
    loadComponent: () =>
      import('./features/methodology/methodology.component').then((m) => m.MethodologyComponent),
  },
  {
    path: 'prywatnosc',
    data: seo(
      'Polityka prywatności',
      'Jakie dane zapisuje trening do testów do Policji, gdzie zostają i jak je usunąć. Bez reklam i śledzenia.',
      'Polityka prywatności',
      '/prywatnosc',
    ),
    loadComponent: () =>
      import('./features/landing/privacy.component').then((m) => m.PrivacyComponent),
  },
  {
    path: 'regulamin',
    data: seo(
      'Regulamin',
      'Zasady korzystania z treningu i zakupu planu PRO: płatność, dostęp, odstąpienie od umowy i reklamacje.',
      'Regulamin',
      '/regulamin',
    ),
    loadComponent: () => import('./features/landing/terms.component').then((m) => m.TermsComponent),
  },
  {
    path: 'rekrutacja',
    title: 'Moja rekrutacja',
    loadComponent: () =>
      import('./features/recruitment/recruitment.component').then((m) => m.RecruitmentComponent),
  },
  {
    path: 'konto',
    title: 'Konto',
    loadComponent: () =>
      import('./features/account/account.component').then((m) => m.AccountComponent),
  },
  { path: '404', title: 'Nie ma takiej strony', loadComponent: notFound },
  { path: '', canActivate: [bankGuard], children: APP_ROUTES },
  { path: '**', title: 'Nie ma takiej strony', loadComponent: notFound },
];
