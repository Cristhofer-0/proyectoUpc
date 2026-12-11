import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { APP_CONFIG } from '../../core/config/app-config';

/**
 * Cabecera oscura (`ink-2`, según `PaletaColores.MD` §5) de la aplicación.
 *
 * Muestra la marca del producto y, cuando no hay sesión iniciada, el enlace
 * "Iniciar sesión". Los datos del usuario y el cierre de sesión viven al pie
 * de la barra lateral.
 */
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
}
