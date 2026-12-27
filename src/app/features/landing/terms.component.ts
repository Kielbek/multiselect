import { Component } from '@angular/core';
import { OWNER } from '../../core/config/owner';
import { terms } from '../../core/legal/terms';
import { LegalComponent } from '../../shared/ui/legal.component';

@Component({
  selector: 'app-terms',
  imports: [LegalComponent],
  template: `<app-legal [doc]="doc" />`,
})
export class TermsComponent {
  protected readonly doc = terms(OWNER);
}
