import { Routes } from '@angular/router';
import { activeSessionGuard, featureGuard, leaveExamGuard } from './core/guards/plan.guard';

const title = (name: string) => `${name} · MultiSelect Trainer PRO`;

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'MultiSelect Trainer PRO',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'trening',
    title: title('Własny trening'),
    canActivate: [featureGuard('fullBank')],
    loadComponent: () =>
      import('./features/exam-runner/session-setup.component').then((m) => m.SessionSetupComponent),
  },
  {
    path: 'sesja',
    title: title('Sesja'),
    canActivate: [activeSessionGuard],
    canDeactivate: [leaveExamGuard],
    loadComponent: () =>
      import('./features/exam-runner/exam-runner.component').then((m) => m.ExamRunnerComponent),
  },
  {
    path: 'powtorki',
    title: title('Do powtórki'),
    loadComponent: () =>
      import('./features/exam-runner/review-list.component').then((m) => m.ReviewListComponent),
  },
  {
    path: 'raport/:id',
    title: title('Raport'),
    loadComponent: () =>
      import('./features/report/report.component').then((m) => m.ReportComponent),
  },
  {
    path: 'rozmowa',
    title: title('Rozmowa z psychologiem'),
    canActivate: [featureGuard('interviewPrep')],
    loadComponent: () =>
      import('./features/interview-prep/interview-prep.component').then(
        (m) => m.InterviewPrepComponent,
      ),
  },
  {
    path: 'baza',
    title: title('Baza pytań'),
    loadComponent: () =>
      import('./features/question-bank/question-bank.component').then(
        (m) => m.QuestionBankComponent,
      ),
  },
  {
    path: 'metodologia',
    title: title('Metodologia i źródła'),
    loadComponent: () =>
      import('./features/methodology/methodology.component').then((m) => m.MethodologyComponent),
  },
  { path: '**', redirectTo: '' },
];
