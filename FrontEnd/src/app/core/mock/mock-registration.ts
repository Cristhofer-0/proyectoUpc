import { HttpInterceptorFn } from '@angular/common/http';
import { mockApiInterceptor } from './mock-api.interceptor';

/**
 * Registro del backend simulado.
 *
 * Devuelve la lista de interceptores que activate el mock. El registro se
 * hace **estáticamente** (importación normal) para que el bundler pueda
 * eliminar el módulo entero cuando la bandera `environment.useMockApi` sea
 * `false`.
 *
 * En el build de producción este fichero se sustituye por
 * `mock-registration.stub.ts` (ver `angular.json` → `fileReplacements`), de
 * modo que el mock **no llega al bundle**: el paquete que se entrega al
 * cliente no contiene ni la semilla de datos ni las reglas del mock.
 */
export function provideMockApi(): HttpInterceptorFn[] {
  return [mockApiInterceptor];
}
