import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Cabecera de página reutilizable.
 *
 * Da el mismo esqueleto a todas las pantallas de negocio: titular,
 * subtítulo opcional y una zona de acciones a la derecha (proyectada con
 * `ng-content`, para poder meter botones o filtros).
 *
 * ```html
 * <app-page-header title="Tickets" subtitle="Bandeja de incidencias">
 *   <app-button label="Nuevo ticket" />
 * </app-page-header>
 * ```
 */
@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeader {
  /** Titular de la página. */
  readonly title = input.required<string>();

  /** Texto de apoyo bajo el titular (opcional). */
  readonly subtitle = input<string>();
}
