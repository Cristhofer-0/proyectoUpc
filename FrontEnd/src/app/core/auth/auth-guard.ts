import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth-service';

/**
 * Protege las rutas que requieren sesión iniciada.
 *
 * Si el usuario intentó acceder a una URL específica, la conserva como
 * `returnUrl` para volver a ella tras iniciar sesión.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }

  const destino = state?.url;
  return destino && destino !== '/'
    ? router.createUrlTree(['/login'], { queryParams: { returnUrl: destino } })
    : router.createUrlTree(['/login']);
};
