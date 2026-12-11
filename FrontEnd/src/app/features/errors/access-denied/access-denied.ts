import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

/**
 * Pantalla de acceso denegado (HTTP 403).
 *
 * El `RoleGuard` redirige aquí cuando el rol del usuario no tiene permiso
 * sobre la sección que intentó abrir; la URL pedida llega en `?returnUrl=`.
 */
@Component({
  selector: 'app-access-denied',
  imports: [RouterLink],
  templateUrl: './access-denied.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessDenied {
  private readonly route = inject(ActivatedRoute);

  /** URL que el usuario intentaba abrir y sobre la que no tiene permiso. */
  protected readonly returnUrl = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('returnUrl'))),
    { initialValue: null },
  );
}
