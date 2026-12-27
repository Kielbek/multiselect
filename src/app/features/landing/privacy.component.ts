import { Component } from '@angular/core';
import { PRIVACY } from '../../core/legal/privacy';
import { LegalComponent } from '../../shared/ui/legal.component';

@Component({
  selector: 'app-privacy',
  imports: [LegalComponent],
  template: `<app-legal [doc]="doc" />`,
})
export class PrivacyComponent {
  protected readonly doc = PRIVACY;
}
