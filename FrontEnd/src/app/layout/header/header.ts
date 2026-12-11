import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { APP_CONFIG } from '../../core/config/app-config';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly auth = inject(AuthService);

  /** Nombre del producto, mostrado como marca en la cabecera. */
  protected readonly appName = APP_CONFIG.appName;

  protected logout(): void {
    this.auth.logout();
  }
}
