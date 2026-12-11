import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Stub de producción del registro del backend simulado.
 *
 * Angular sustituye `mock-registration.ts` por este fichero en el build de
 * producción (`angular.json` → `configurations.production.fileReplacements`).
 * Como aquí **no se importa** ningún módulo del mock, el empaquetador no
 * puede arrastrarlo al bundle: el código simulado desaparece por completo del
 * artefacto que se despliega.
 *
 * La bandera `environment.useMockApi` sigue siendo la que decide en tiempo de
 * ejecución; este stub es la segunda barrera, que garantiza la ausencia del
 * mock en el bundle aunque el plegado de constantes del bundler no llegara a
 * eliminar la rama.
 */
export function provideMockApi(): HttpInterceptorFn[] {
  return [];
}
