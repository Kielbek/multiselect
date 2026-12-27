import { Component } from '@angular/core';
import { OWNER } from '../../core/config/owner';
import { privacy } from '../../core/legal/privacy';
import { LegalComponent } from '../../shared/ui/legal.component';

@Component({
  selector: 'app-privacy',
  imports: [LegalComponent],
  template: `<app-legal [doc]="doc" />`,
})
export class PrivacyComponent {
  protected readonly doc = privacy(OWNER);
}
