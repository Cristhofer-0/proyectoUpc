import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button } from '../button/button';

/**
 * Estado de error reutilizable (CP-016 y Tabla 3 del enunciado).
 *
 * Cubre los errores que la UI debe mostrar tras una consulta fallida: 404
 * (recurso inexistente), 5xx (error del servidor) o cualquier fallo de red.
 *
 * Es **accesible**: el contenedor lleva `role="alert"`, de modo que el
 * lector de pantalla interrumpe para anunciar el fallo.
 *
 * La acción "Reintentar" es el gancho que permite a cada pantalla
 * **re-disparar su consulta** (no la vuelve a ejecutar el componente):
 *
 * ```html
 * <app-error-state message="No se pudieron cargar los tickets." (retry)="cargar()" />
 * ```
 */
@Component({
  selector: 'app-error-state',
  imports: [Button],
  templateUrl: './error-state.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorState {
  /** Mensaje del error (normalmente el que devuelve la API). */
  readonly message = input('Ha ocurrido un error inesperado.');

  /** Titular opcional; si no se indica, sólo se muestra el mensaje. */
  readonly title = input<string>();

  /**
   * Etiqueta de la acción de recuperación.
   *
   * Por defecto es "Reintentar". Si se deja vacía, no se pinta el botón
   * (útil cuando la pantalla ofrece otro camino, como "Volver al listado").
   */
  readonly actionLabel = input('Reintentar');

  /** Evento emitido cuando el usuario pulsa la acción de recuperación. */
  readonly retry = output<void>();
}
