import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Estado de carga reutilizable (CP-016).
 *
 * Se muestra mientras una vista espera la respuesta del backend. Es
 * **accesible**: el contenedor lleva `role="status"` y `aria-live="polite"`,
 * de modo que un lector de pantalla anuncia la carga sin robar el foco.
 *
 * Uso típico:
 *
 * ```html
 * @if (cargando()) {
 *   <app-loading-state message="Cargando tickets…" context="Consultando al servidor" />
 * }
 * ```
 */
@Component({
  selector: 'app-loading-state',
  templateUrl: './loading-state.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingState {
  /** Texto principal del indicador. */
  readonly message = input('Cargando…');

  /**
   * Mensaje de contexto opcional.
   *
   * Aclara **qué** se está cargando ("Consultando los tickets del equipo",
   * "Guardando los cambios"), sin repetir el texto principal.
   */
  readonly context = input<string>();
}
