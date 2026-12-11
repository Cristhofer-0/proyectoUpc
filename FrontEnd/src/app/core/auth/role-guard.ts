import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RolNombre } from '../../shared/models/usuario';
import { AuthService } from './auth-service';

/**
 * Protege las rutas que requieren uno de los roles indicados en
 * `route.data['roles']`.
 *
 * - Sin sesión iniciada → redirige a `/login` con `returnUrl`.
 * - Con sesión pero sin ninguno de los roles → redirige a `/403` con
 *   `returnUrl`, para que el usuario sepa qué sección no puede abrir.
 * - Si la ruta no declara roles, basta con tener sesión.
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const roles = (route.data?.['roles'] ?? []) as RolNombre[];

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  if (roles.length === 0 || auth.hasRole(...roles)) {
    return true;
  }

  return router.createUrlTree(['/403'], { queryParams: { returnUrl: state.url } });
};
