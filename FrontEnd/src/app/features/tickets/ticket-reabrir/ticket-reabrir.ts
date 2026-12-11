/**
 * Diálogo de reapertura de tickets (E2-T4 — HU-010).
 *
 * La reapertura es la **única salida** de un ticket resuelto o cerrado:
 *
 * - sólo la ofrece el rol **Solicitante** que registró el ticket;
 * - sólo está disponible desde los estados `Resuelto` y `Cerrado`;
 * - exige un **motivo**, que queda registrado en la bitácora.
 *
 * El backend es la autoridad: si el ticket no está en un estado reabrible,
 * responde **409** y el diálogo muestra el mensaje sin cerrarse.
 */

import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
import { ApiHttpError } from '../../../core/http/api-error';
import { Ticket } from '../../../shared/models/ticket';
import { Button } from '../../../shared/ui/button/button';
import { TicketService } from '../services/ticket.service';

/**
 * Datos que recibe el diálogo de reapertura.
 */
export interface DatosReapertura {
  /** Identificador del ticket. */
  ticketId: string;
  /** Código correlativo del ticket (sólo para el título del diálogo). */
  codigo?: string;
  /** Estado desde el que se reabre el ticket. */
  estadoActual?: string;
}

@Component({
  selector: 'app-ticket-reabrir',
  imports: [
    Button,
    MatDialogActions,
    MatDialogContent,
    MatDialogTitle,
    MatFormField,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
  ],
  templateUrl: './ticket-reabrir.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketReabrir {
  private readonly ticketService = inject(TicketService);
  private readonly dialogRef = inject<MatDialogRef<TicketReabrir, Ticket>>(MatDialogRef);

  /** Datos con los que se abrió el diálogo. */
  protected readonly datos = inject<DatosReapertura>(MAT_DIALOG_DATA);

  /** `true` mientras se envía la reapertura. */
  protected readonly enviando = signal(false);

  /** Mensaje del error devuelto por el servidor. */
  protected readonly error = signal<string | null>(null);

  /** Motivo de la reapertura (obligatorio). */
  protected readonly form = inject(FormBuilder).nonNullable.group({
    motivo: ['', [Validators.required, Validators.minLength(10)]],
  });

  /** `true` si el motivo ya cumple los requisitos mínimos. */
  protected readonly puedeConfirmar = signal(false);

  /** Envía la reapertura al backend. */
  protected confirmar(): void {
    const motivo = this.form.controls.motivo.value.trim();

    if (!motivo) {
      this.form.controls.motivo.markAsTouched();
      return;
    }

    this.enviando.set(true);
    this.error.set(null);

    this.ticketService.reabrir(this.datos.ticketId, motivo).subscribe({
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

  /** Cierra el diálogo sin reabrir el ticket. */
  protected cancelar(): void {
    this.dialogRef.close();
  }
}
