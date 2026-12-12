/**
 * Diálogo de cambio de estado (E2-T5 — HU-006).
 *
 * ## El servidor es la autoridad de las transiciones
 *
 * El detalle del ticket expone `transicionesPermitidas[]`: la lista de estados
 * destino que el backend acepta **para el rol del usuario**. El diálogo sólo
 * ofrece esos destinos, de modo que la interfaz no puede proponer una
 * transición inválida.
 *
 * ## 409: la regla incumplida se muestra y la vista no se desincroniza
 *
 * Si aun así el servidor responde con un **409** (por ejemplo, porque otro
 * técnico cambió el estado mientras el diálogo estaba abierto), el mensaje de
 * la regla incumplida se muestra **dentro del diálogo** y el diálogo **no se
 * cierra**. Como la pantalla que muestra el estado sólo se actualiza cuando
 * el diálogo termina con éxito, el estado en pantalla **no cambia** (CP-015).
 */

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { ApiHttpError } from '../../../core/http/api-error';
import { estadoLabelACodigo } from '../../../core/http/backend-mappers';
import { Estado } from '../../../shared/models/catalogo';
import { EstadoTicket, Ticket } from '../../../shared/models/ticket';
import { Button } from '../../../shared/ui/button/button';
import { TicketService } from '../services/ticket.service';

/**
 * Datos que recibe el diálogo de cambio de estado.
 */
export interface DatosCambioEstado {
  /** Identificador del ticket. */
  ticketId: string;
  /** Código correlativo del ticket (sólo para el título del diálogo). */
  codigo?: string;
  /** Estado actual del ticket. */
  estadoActual: EstadoTicket;
  /** Estados destino permitidos por el servidor. */
  transicionesPermitidas: EstadoTicket[];
  /**
   * Catálogo de estados.
   *
   * Permite traducir el nombre del estado destino a su identificador de
   * catálogo, que es lo que espera `PATCH /api/tickets/{id}/estado`. Si no se
   * proporciona, se envía el nombre (el backend lo resuelve por id **o** por
   * nombre).
   */
  estados?: Estado[];
}

/** Estados del ciclo de vida del ticket, mostrados con reglas visibles (PM-04). */
const ESTADOS_FLUJO: readonly EstadoTicket[] = [
  'Nuevo',
  'En análisis',
  'En atención',
  'En espera de terceros',
  'Resuelto',
  'Cerrado',
  'Reabierto',
];

@Component({
  selector: 'app-ticket-status',
  imports: [
    Button,
    MatDialogActions,
    MatDialogContent,
    MatDialogTitle,
    MatFormField,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    ReactiveFormsModule,
  ],
  templateUrl: './ticket-status.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketStatus {
  private readonly ticketService = inject(TicketService);
  private readonly dialogRef = inject<MatDialogRef<TicketStatus, Ticket>>(MatDialogRef);

  /** Datos con los que se abrió el diálogo. */
  protected readonly datos = inject<DatosCambioEstado>(MAT_DIALOG_DATA);

  /** Estado destino elegido por el usuario. */
  protected readonly destino = signal<EstadoTicket | ''>('');

  /** `true` mientras se envía el cambio de estado. */
  protected readonly enviando = signal(false);

  /**
   * Mensaje del error devuelto por el servidor.
   *
   * En el caso del **409** es el texto que explica la regla de negocio
   * incumplida (CP-001).
   */
  protected readonly error = signal<string | null>(null);

  /** Todos los estados del flujo (los no permitidos se muestran deshabilitados). */
  protected readonly todosLosEstados = ESTADOS_FLUJO;

  /** Comentario escrito por el usuario (reactivo para validación y contador). */
  protected readonly comentarioTexto = signal('');

  /** Comentario opcional (obligatorio en "En espera de terceros" y "Resuelto"). */
  protected readonly form = inject(FormBuilder).nonNullable.group({
    comentario: ['', [Validators.maxLength(500)]],
  });

  /** `true` cuando el estado destino exige explicar el motivo o solución. */
  protected readonly requiereComentario = computed(
    () => this.destino() === 'En espera de terceros' || this.destino() === 'Resuelto',
  );

  /** `true` si el usuario eligió un estado permitido y cumplió el comentario requerido. */
  protected readonly puedeConfirmar = computed(
    () =>
      Boolean(this.destino()) &&
      (!this.requiereComentario() || this.comentarioTexto().trim().length > 0),
  );

  /** Indica si el estado está permitido desde el estado actual. */
  protected esPermitido(estado: EstadoTicket): boolean {
    return this.datos.transicionesPermitidas.includes(estado);
  }

  /** Registra el estado destino elegido. */
  protected onDestino(valor: string): void {
    this.destino.set((valor || '') as EstadoTicket | '');
  }

  /** Actualiza el texto reactivo del comentario. */
  protected onComentarioInput(event: Event): void {
    this.comentarioTexto.set((event.target as HTMLTextAreaElement).value);
  }

  /**
   * Envía el cambio de estado.
   *
   * Si el servidor responde con un error, el diálogo **permanece abierto** y
   * muestra el mensaje: el estado del ticket en pantalla no cambia.
   */
  protected confirmar(): void {
    const destino = this.destino();

    if (!destino || !this.puedeConfirmar()) {
      return;
    }

    this.enviando.set(true);
    this.error.set(null);

    const comentario = this.form.controls.comentario.value.trim();

    this.ticketService
      .cambiarEstado(this.datos.ticketId, {
        estado: this.resolverEstadoCodigo(destino),
        ...(comentario ? { comentario } : {}),
      })
      .subscribe({
        next: (ticket) => {
          this.enviando.set(false);
          this.dialogRef.close(ticket);
        },
        error: (err: ApiHttpError) => {
          this.enviando.set(false);
          this.error.set(err.message);
        },
      });
  }

  /** Cierra el diálogo sin aplicar ningún cambio. */
  protected cancelar(): void {
    this.dialogRef.close();
  }

  /**
   * Traduce el nombre del estado destino a su código del backend (ej. `EN_ATENCION`).
   */
  private resolverEstadoCodigo(nombre: EstadoTicket): string {
    const catalogo = this.datos.estados ?? [];

    return catalogo.find((estado) => estado.nombre === nombre)?.codigo ?? estadoLabelACodigo(nombre);
  }
}
