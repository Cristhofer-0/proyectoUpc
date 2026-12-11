/**
 * Interceptor del backend simulado.
 *
 * Intercepta **todas** las peticiones a `/api/**` y las resuelve contra el
 * router del mock, sin llegar nunca a la red. Reproduce el sobre y los
 * errores del backend real, de modo que las features no cambian ni una línea
 * cuando exista Spring Boot.
 *
 * ## Orden de los interceptores
 *
 * El mock se registra **antes** que `authInterceptor` y que
 * `errorInterceptor` (ver `app.config.ts`) por dos motivos:
 *
 * 1. **Sustituye la capa de red**: al cortocircuitar la cadena, la petición
 *    no sale del navegador; si el mock fuera el último, `authInterceptor` y
 *    `errorInterceptor` se ejecutarían igualmente sobre una petición que
 *    después se responde en local.
 * 2. **Es la autoridad del servidor**: la validación del token, de los
 *    permisos y de las reglas de negocio ocurre *antes* de que la interfaz
 *    pueda hacer nada, igual que en Spring Boot.
 *
 * Como el mock corta la cadena, suple dos cosas del `authInterceptor` y del
 * `errorInterceptor`:
 *
 * - **Token**: `authInterceptor` añadiría la cabecera `Authorization`, pero
 *   como el mock corre antes, resuelve el token de la sesión y lo exige
 *   igualmente. Sin token válido la respuesta es **401**.
 * - **Efectos del error**: el `errorInterceptor` cierra la sesión ante un
 *   401 y redirige a `/403` ante un 403. El mock reproduce esos mismos
 *   efectos para que el comportamiento de la aplicación sea idéntico con y
 *   sin backend real.
 *
 * Los errores se rechazan como `ApiHttpError` (código HTTP, mensaje y errores
 * por campo), que es el mismo tipo que produce `ApiService` con el backend
 * real.
 */

import { HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, defer, of, throwError } from 'rxjs';
import { AuthService } from '../auth/auth-service';
import { ApiHttpError, toApiError } from '../http/api-error';
import { obtenerDb } from './mock-db';
import { ejecutarMock, extraerToken, resolverUsuario } from './mock-router';

/** Prefijo de las rutas que atiende el mock. */
export const PREFIJO_API = '/api';

/**
 * Interceptor del backend simulado.
 *
 * Sólo interviene en las peticiones a `/api/**`; el resto se delegates en la
 * cadena normal de interceptores.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(PREFIJO_API)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const router = inject(Router);

  return defer(() => {
    const token = extraerToken(req) ?? auth.token;
    const usuario = resolverUsuario(obtenerDb(), token);
    const respuesta = ejecutarMock(req, usuario);

    return of(
      new HttpResponse({
        status: respuesta.status,
        body: { data: respuesta.data, message: respuesta.message },
        url: req.url,
      }),
    );
  }).pipe(
    catchError((error: unknown) => {
      const apiError = normalizarError(error);
      aplicarEfectosDeError(apiError, req, auth, router);
      return throwError(() => apiError);
    }),
  );
};

/**
 * Normaliza el error del mock al tipo que consume la aplicación.
 *
 * El router del mock lanza `ApiHttpError`; cualquier otro fallo se convierte
 * en un error 500 con un mensaje genérico.
 */
function normalizarError(error: unknown): ApiHttpError {
  if (error instanceof ApiHttpError) {
    return error;
  }

  return toApiError(error);
}

/**
 * Reproduce los efectos de interfaz del `errorInterceptor`.
 *
 * - **401** (token ausente o inválido): se cierra la sesión y se vuelve al
 *   login.
 * - **403** (rol sin permiso): se redirige a la página de acceso denegado.
 *
 * El propio login queda excluido para no provocar un bucle entre la pantalla
 * de acceso y el interceptor.
 */
function aplicarEfectosDeError(
  error: ApiHttpError,
  req: HttpRequest<unknown>,
  auth: AuthService,
  router: Router,
): void {
  if (req.url.includes('/auth/login')) {
    return;
  }

  if (error.status === 401) {
    auth.logout(router.url);
    return;
  }

  if (error.status === 403) {
    void router.navigate(['/403'], { queryParams: { returnUrl: router.url } });
  }
}
