import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button } from '../button/button';

/**
 * Estado vacío reutilizable (CP-016).
 *
 * Se muestra cuando una consulta devuelve **cero resultados**: no es un
 * error, simplemente no hay datos que mostrar. Por eso la acción es
 * **opcional**: cada pantalla decide qué ofrecer ("Nuevo ticket",
 * "Limpiar filtros", "Ver el tablero"…).
 *
 * Uso típico:
 *
 * ```html
 * <app-empty-state
 *   title="No hay tickets"
 *   message="Todavía no has registrado ninguna solicitud."
 *   actionLabel="Nuevo ticket"
 *   (action)="abrirFormulario()"
 * />
 * ```
 */
@Component({
  selector: 'app-empty-state',
  imports: [Button],
  templateUrl: './empty-state.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyState {
  /** Titular del estado vacío. */
  readonly title = input.required<string>();

  /** Texto explicativo: qué ha pasado y qué puede hacer el usuario. */
  readonly message = input<string>();

  /**
   * Etiqueta de la acción opcional.
   *
   * Si no se indica (o se deja vacía) **no se pinta ningún botón**: el
   * componente sirve para los listados sin acciones.
   */
  readonly actionLabel = input<string>();

  /** Evento emitido cuando el usuario pulsa la acción opcional. */
  readonly action = output<void>();
}
