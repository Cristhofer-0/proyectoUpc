import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Nombres de prioridad del catálogo de SIGET.
 *
 * El catálogo es administrable, así que el chip acepta cualquier cadena
 * (el backend podría añadir prioridades); esta unión sólo documenta los
 * tres valores esperados.
 */
export type PrioridadNombre = 'Alta' | 'Media' | 'Baja';

/**
 * Colores de cada prioridad, usando los tokens del tema:
 * `--color-priority-alta`, `--color-priority-media` y `--color-priority-baja`.
 */
const PRIORIDAD_CLASSES: Record<string, string> = {
  alta: 'border-priority-alta/30 bg-priority-alta/10 text-priority-alta',
  media: 'border-priority-media/30 bg-priority-media/10 text-priority-media',
  baja: 'border-priority-baja/30 bg-priority-baja/10 text-priority-baja',
};

/** Color de reserva para prioridades fuera del catálogo conocido. */
const PRIORIDAD_CLASSES_POR_DEFECTO = 'border-border bg-surface-alt text-text-muted';

/** Clases base del chip: forma, tipografía y ajuste al contenido. */
const BASE_CLASSES =
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ' +
  'whitespace-nowrap';

/**
 * Chip de prioridad de un ticket.
 *
 * Pinta la prioridad con el color que le corresponde (Alta en rojo, Media en
 * ámbar y Baja en azul) y reutiliza los mismos tokens que el tablero de
 * indicadores.
 *
 * ```html
 * <app-priority-chip [prioridad]="ticket.prioridad.nombre" />
 * ```
 */
@Component({
  selector: 'app-priority-chip',
  templateUrl: './priority-chip.html',
  host: { class: 'inline-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PriorityChip {
  /**
   * Nombre de la prioridad.
   *
   * Se tipa como `string` (y no como la unión {@link PrioridadNombre})
   * porque el catálogo de prioridades es administrable: el backend puede
   * devolver un valor distinto del habitual y el chip debe seguir pintando
   * algo legible.
   */
  readonly prioridad = input.required<string>();

  /** Clases de Tailwind del chip, según la prioridad. */
  protected readonly classes = computed(
    () =>
      `${BASE_CLASSES} ${
        PRIORIDAD_CLASSES[this.normalizar(this.prioridad())] ?? PRIORIDAD_CLASSES_POR_DEFECTO
      }`,
  );

  /**
   * Normaliza el nombre de la prioridad para poder compararlo.
   *
   * Minúsculas y sin tildes ("Alta" → "alta"), de modo que "ALTA" o "álta"
   * se pinten igual que "Alta".
   */
  private normalizar(valor: string): string {
    return valor
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
}
