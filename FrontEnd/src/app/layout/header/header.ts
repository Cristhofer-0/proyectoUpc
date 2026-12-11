import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { APP_CONFIG } from '../../core/config/app-config';
import { InitialsPipe } from '../../shared/pipes/initials-pipe';
import { ETIQUETA_ROL } from '../menu';

/**
 * Cabecera de la aplicación.
 *
 * Muestra la marca del producto, el **badge del rol** del usuario actual,
 * un avatar con sus iniciales y el botón de salir. Sin sesión iniciada, en
 * lugar de esos elementos ofrece el enlace "Iniciar sesión".
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, InitialsPipe],
  templateUrl: './header.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly auth = inject(AuthService);

  /** Nombre del producto, mostrado como marca en la cabecera. */
  protected readonly appName = APP_CONFIG.appName;

  /** Rótulo legible de cada rol, para el badge de la cabecera. */
  protected readonly etiquetasRol = ETIQUETA_ROL;

  protected logout(): void {
    this.auth.logout();
  }
}
