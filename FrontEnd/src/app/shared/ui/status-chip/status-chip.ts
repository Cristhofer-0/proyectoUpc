import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EstadoTicket } from '../../models/ticket';

/**
 * Colores de cada estado del ciclo de vida.
 *
 * Se usan **únicamente tokens del tema** (`src/styles/styles.css`): nada de
 * colores sueltos. La paleta reparte los siete estados entre familias que el
 * usuario distingue de un vistazo, y **ninguno usa el color de marca** (la
 * marca es "acción", no un estado):
 *
 * - **Nuevo** → azul (`status-abierto`): la solicitud acaba de entrar.
 * - **En análisis** → violeta (`status-en-progreso`): el técnico está evaluando.
 * - **En atención** → ámbar (`priority-media`): hay trabajo activo en curso.
 * - **En espera de terceros** → gris (`text-muted`): bloqueado por fuera.
 * - **Resuelto** → verde (`status-resuelto`): solucionado dentro del SLA.
 * - **Cerrado** → carbón (`text`): finalizado y archivado.
 * - **Reabierto** → carmesí (`sla-vencido`): volvió a abrirse.
 */
const ESTADO_CLASSES: Record<EstadoTicket, string> = {
  Nuevo: 'border-status-abierto/30 bg-status-abierto/10 text-status-abierto',
  'En análisis': 'border-status-en-progreso/30 bg-status-en-progreso/10 text-status-en-progreso',
  'En atención': 'border-priority-media/30 bg-priority-media/10 text-priority-media',
  'En espera de terceros': 'border-border bg-surface-alt text-text-muted',
  Resuelto: 'border-status-resuelto/30 bg-status-resuelto/10 text-status-resuelto',
  Cerrado: 'border-border bg-surface-alt text-text',
  Reabierto: 'border-sla-vencido/30 bg-sla-vencido/10 text-sla-vencido',
};

/** Clases base del chip: forma, tipografía y ajuste al contenido. */
const BASE_CLASSES =
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ' +
  'whitespace-nowrap';

/**
 * Chip de estado de un ticket.
 *
 * Pinta el estado del ciclo de vida con el color que le corresponde, de
 * modo que en el listado se distinga de un vistazo en qué fase está cada
 *ticket.
 *
 * ```html
 * <app-status-chip [estado]="ticket.estado" />
 * ```
 */
@Component({
  selector: 'app-status-chip',
  templateUrl: './status-chip.html',
  host: { class: 'inline-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusChip {
  /** Estado del ticket que se quiere pintar. */
  readonly estado = input.required<EstadoTicket>();

  /** Clases de Tailwind del chip, según el estado. */
  protected readonly classes = computed(() => `${BASE_CLASSES} ${ESTADO_CLASSES[this.estado()]}`);
}
