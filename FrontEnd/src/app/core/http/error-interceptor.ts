import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth-service';
import { toApiError } from './api-error';

/**
 * Manejo centralizado de errores (Tabla 3 del §5.1.3 del enunciado).
 *
 * Traduce el código HTTP de la respuesta fallida a un comportamiento de
 * interfaz:
 *
 * | Código | Comportamiento                                          |
 * | ------ | ------------------------------------------------------- |
 * | 200/201| No interviene: la vista se actualiza y confirma.       |
 * | 400    | Se propagan los errores por campo (los pinta el formulario). |
 * | 401    | Se cierra la sesión y se redirige a `/login`.            |
 * | 403    | Se redirige a `/403` (acceso denegado).                  |
 * | 404    | Se propaga el mensaje; lo muestra el estado de error.    |
 * | 409    | Se propaga el mensaje de la regla incumplida.            |
 * | 5xx    | Se propaga un mensaje genérico con opción de reintentar. |
 *
 * La petición que falla se normaliza siempre a `ApiHttpError`, de modo que
 * los componentes reciben el mismo tipo de error sea cual sea el código.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      const apiError = toApiError(error);

      // El propio login no puede redirigir: hacerlo cerraría un bucle entre
      // la pantalla de acceso y el interceptor.
      const esLogin = req.url.includes('/auth/login');

      if (!esLogin) {
        if (apiError.status === 401) {
          // Token ausente, inválido o vencido: se cierra la sesión.
          auth.logout(router.url);
        } else if (apiError.status === 403) {
          // El rol no tiene permiso sobre la operación.
          router.navigate(['/403'], { queryParams: { returnUrl: router.url } });
        }
      }

      return throwError(() => apiError);
    }),
  );
};
