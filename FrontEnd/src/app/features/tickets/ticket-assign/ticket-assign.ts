/**
 * Diálogo de asignación de tickets (E2-T4 — HU-005).
 *
 * Sólo el rol **Coordinador** puede asignar un ticket a un técnico (el
 * backend responde 403 a los demás roles).
 *
 * El diálogo carga la lista de técnicos desde `GET /api/usuarios?rol=TECNICO`
 * y envía `PUT /api/tickets/{id}/asignacion`; el backend registra la
 * asignación en la bitácora del ticket.
 */

import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { ApiHttpError } from '../../../core/http/api-error';
import { Ticket } from '../../../shared/models/ticket';
import { Usuario, UsuarioResumen } from '../../../shared/models/usuario';
import { Button } from '../../../shared/ui/button/button';
import { DirectorioService } from '../services/directorio.service';
import { TicketService } from '../services/ticket.service';

/**
 * Datos que recibe el diálogo de asignación.
 */
export interface DatosAsignacion {
  /** Identificador del ticket. */
  ticketId: string;
  /** Código correlativo del ticket (sólo para el título del diálogo). */
  codigo?: string;
  /** Técnico asignado actualmente (o `null` si el ticket no tiene técnico). */
  tecnicoActual?: UsuarioResumen | null;
}

@Component({
  selector: 'app-ticket-assign',
  imports: [
    Button,
    MatDialogActions,
    MatDialogContent,
    MatDialogTitle,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    ReactiveFormsModule,
  ],
  templateUrl: './ticket-assign.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketAssign implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly directorioService = inject(DirectorioService);
  private readonly dialogRef = inject<MatDialogRef<TicketAssign, Ticket>>(MatDialogRef);

  /** Datos con los que se abrió el diálogo. */
  protected readonly datos = inject<DatosAsignacion>(MAT_DIALOG_DATA);

  /** Lista de técnicos disponibles para asignar. */
  protected readonly tecnicos = signal<Usuario[]>([]);

  /** `true` mientras se carga el directorio de técnicos. */
  protected readonly cargando = signal(true);

  /** `true` mientras se envía la asignación. */
  protected readonly enviando = signal(false);

  /** Mensaje del error devuelto por el servidor. */
  protected readonly error = signal<string | null>(null);

  /** Técnico elegido por el usuario. */
  protected readonly form = inject(FormBuilder).nonNullable.group({
    tecnicoId: ['', Validators.required],
  });

  /** `true` si el usuario ya eligió un técnico. */
  protected readonly puedeConfirmar = signal(false);

  ngOnInit(): void {
    this.cargarTecnicos();
  }

  /** Registra el técnico elegido. */
  protected onTecnico(valor: string): void {
    this.puedeConfirmar.set(Boolean(valor));
  }

  /**
   * Envía la asignación.
   *
   * Si el servidor responde con un error, el diálogo **permanece abierto** y
   * muestra el mensaje; la pantalla que muestra el ticket no cambia.
   */
  protected confirmar(): void {
    const tecnicoId = this.form.controls.tecnicoId.value;

    if (!tecnicoId) {
      return;
    }

    this.enviando.set(true);
    this.error.set(null);

    this.ticketService.asignar(this.datos.ticketId, tecnicoId).subscribe({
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

  /** Carga la lista de técnicos (usuarios con rol Técnico). */
  private cargarTecnicos(): void {
    this.directorioService.usuarios('TECNICO').subscribe({
      next: (usuarios) => {
        this.tecnicos.set(usuarios.filter((usuario) => usuario.activo !== false));
        this.cargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.error.set(err.message);
        this.cargando.set(false);
      },
    });
  }
}
