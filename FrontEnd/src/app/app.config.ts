import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth-interceptor';
import { errorInterceptor } from './core/http/error-interceptor';
import { provideMockApi } from './core/mock/mock-registration';

/**
 * Interceptores HTTP, **en el orden en que se ejecutan**.
 *
 * El backend simulado (`core/mock`) va **primero** porque sustituye por
 * completo la capa de red: si fuera el último, la petición saldría a la red
 * real antes de que el mock pudiese responder. Al ir primero, además, es la
 * autoridad del servidor: valida el token, los permisos y las reglas de
 * negocio antes de que la interfaz pueda hacer nada, igual que hará Spring
 * Boot.
 *
 * El mock sólo se registra cuando `environment.useMockApi` es `true`
 * (desarrollo). En producción la bandera es `false` **y** el fichero de
 * registro se sustituye por un stub vacío, así que el código del mock no
 * llega al bundle.
 */
const HTTP_INTERCEPTORS = environment.useMockApi
  ? [...provideMockApi(), authInterceptor, errorInterceptor]
  : [authInterceptor, errorInterceptor];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // El orden importa: primero el mock (que corta la cadena), después el
    // que añade el token y por último el que traduce los errores a
    // comportamientos de interfaz.
    provideHttpClient(withInterceptors(HTTP_INTERCEPTORS)),
  ],
};
