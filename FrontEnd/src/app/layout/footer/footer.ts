import { ChangeDetectionStrategy, Component } from '@angular/core';
import { APP_CONFIG } from '../../core/config/app-config';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  /** Nombre del producto y su descripción oficial. */
  protected readonly appName = APP_CONFIG.appName;
  protected readonly appDescription = APP_CONFIG.appDescription;
}
