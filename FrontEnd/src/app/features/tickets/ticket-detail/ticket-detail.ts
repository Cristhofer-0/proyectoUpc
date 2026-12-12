/**
 * Detalle del ticket (E2-T4 — HU-004, HU-005, HU-006, HU-007 y HU-010).
 *
 * Concentra todo el ciclo de vida de un ticket en una pantalla:
 *
 * - **Cabecera**: código, título, estado, prioridad, solicitante, técnico,
 *   SLA y fechas (HU-004).
 * - **Datos**: descripción, categoría y metadatos.
 * - **Bitácora**: línea de tiempo cronológica y registro de avances (HU-007).
 * - **Asignaciones**: técnico responsable e historial de asignaciones.
 *
 * ## Acciones y permisos
 *
 * | Acción        | Quién puede                                   | Endpoint                            |
 * | ------------- | --------------------------------------------- | ----------------------------------- |
 * | Asignar       | Coordinador y Administrador                   | `PUT /api/tickets/{id}/asignacion`  |
 * | Cambiar estado| Roles con transición (técnico y coordinador)   | `PATCH /api/tickets/{id}/estado`    |
 * | Reabrir       | Solicitante dueño, desde `Resuelto`/`Cerrado` | `POST /api/tickets/{id}/reapertura` |
 *
 * Los diálogos son los que hacen la llamada al servidor: si el backend
 * responde con un error (por ejemplo, un **409** por una transición no
 * permitida), el diálogo muestra el mensaje y **no se cierra**, de modo que
 * el estado que muestra esta pantalla **no cambia** (CP-015).
 */

import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth-service';
import { ApiHttpError } from '../../../core/http/api-error';
import { Estado } from '../../../shared/models/catalogo';
import { Ticket } from '../../../shared/models/ticket';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LoadingState } from '../../../shared/ui/loading-state/loading-state';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { PriorityChip } from '../../../shared/ui/priority-chip/priority-chip';
import { StatusChip } from '../../../shared/ui/status-chip/status-chip';
import { Bitacora as PanelBitacora } from '../bitacora/bitacora';
import { CatalogosService } from '../services/catalogos.service';
import { TicketService } from '../services/ticket.service';
import { TicketAssign } from '../ticket-assign/ticket-assign';
import { TicketReabrir } from '../ticket-reabrir/ticket-reabrir';
import { TicketStatus } from '../ticket-status/ticket-status';

@Component({
  selector: 'app-ticket-detail',
  imports: [
    Button,
    Card,
    DatePipe,
    ErrorState,
    LoadingState,
    MatTab,
    MatTabGroup,
    PageHeader,
    PanelBitacora,
    PriorityChip,
    RouterLink,
    StatusChip,
  ],
  templateUrl: './ticket-detail.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketDetail {
  private readonly ticketService = inject(TicketService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  /**
   * Identificador del ticket.
   *
   * Lo enlaza el router desde el parámetro de la ruta `/tickets/:id`.
   */
  readonly id = input.required<string>();

  /** Ticket cargado desde el servidor. */
  protected readonly ticket = signal<Ticket | null>(null);

  /** `true` mientras se carga el ticket. */
  protected readonly cargando = signal(true);

  /** Mensaje del error de la última consulta. */
  protected readonly error = signal<string | null>(null);

  /** Catálogo de estados (para traducir el nombre destino a su id). */
  protected readonly catalogoEstados = signal<Estado[]>([]);

  /**
   * Contador de refresco de la bitácora.
   *
   * Cada vez que una acción añade una entrada al historial (asignación,
   * cambio de estado o reapertura) se incrementa, y el panel de bitácora
   * vuelve a consultarlo.
   */
  protected readonly refrescoBitacora = signal(0);

  /* --------------------------------------------------------------------- */
  /* Permisos y acciones disponibles                                         */
  /* --------------------------------------------------------------------- */

  /** El coordinador y el administrador pueden asignar tickets a un técnico (HU-005). */
  protected readonly puedeAsignar = computed(
    () =>
      this.authService.hasPermission('TICKET_ASIGNAR') ||
      this.authService.hasRole('COORDINADOR', 'ADMINISTRADOR'),
  );

  /** Ruta del listado al que vuelve el solicitante (el suyo) o el resto. */
  protected readonly rutaListado = computed(() =>
    this.authService.hasRole('SOLICITANTE') ? '/tickets/mios' : '/tickets',
  );

  /** Estados destino que el servidor permite desde el estado actual. */
  protected readonly transiciones = computed(() => this.ticket()?.transicionesPermitidas ?? []);

  /** Hay algún cambio de estado disponible para este usuario. */
  protected readonly puedeCambiarEstado = computed(() => this.transiciones().length > 0);

  /**
   * La reapertura es sólo del solicitante que registró el ticket y sólo
   * desde los estados `Resuelto` y `Cerrado` (HU-010).
   */
  protected readonly puedeReabrir = computed(() => {
    const ticket = this.ticket();
    const usuario = this.authService.user();

    if (!ticket || !usuario) {
      return false;
    }

    const esSolicitante = this.authService.hasRole('SOLICITANTE');
    const esDueno = ticket.solicitante.id === usuario.id;
    const esReabrible = ticket.estado === 'Resuelto' || ticket.estado === 'Cerrado';

    return esSolicitante && esDueno && esReabrible;
  });

  /** Historial de asignaciones del ticket (entradas de tipo `ASIGNACION`). */
  protected readonly historialAsignaciones = computed(
    () => this.ticket()?.bitacora?.filter((entrada) => entrada.tipo === 'ASIGNACION') ?? [],
  );

  /** Texto del SLA: vencido, en curso o detenido. */
  protected readonly textoSla = computed(() => {
    const ticket = this.ticket();

    if (!ticket) {
      return '';
    }

    if (ticket.slaVencido) {
      return `SLA vencido (${ticket.slaHoras} h comprometidas)`;
    }

    if (ticket.horasRestantesSla === null) {
      return `SLA detenido (${ticket.slaHoras} h comprometidas)`;
    }

    return `Faltan ${ticket.horasRestantesSla} h de SLA (${ticket.slaHoras} h comprometidas)`;
  });

  constructor() {
    // El ticket se carga en cuanto se conoce su identificador.
    effect(() => {
      const id = this.id();

      if (id) {
        this.cargar(id);
      }
    });
  }

  /* --------------------------------------------------------------------- */
  /* Acciones                                                               */
  /* --------------------------------------------------------------------- */

  /** Abre el diálogo de asignación de técnico (HU-005). */
  protected abrirAsignacion(): void {
    const ticket = this.ticket();

    if (!ticket) {
      return;
    }

    this.dialog
      .open(TicketAssign, {
        data: {
          ticketId: ticket.id,
          codigo: ticket.codigo,
          tecnicoActual: ticket.tecnico,
        },
        width: '520px',
      })
      .afterClosed()
      .subscribe((resultado?: Ticket) => {
        if (resultado) {
          this.aplicarResultado(resultado, `Ticket ${resultado.codigo} asignado correctamente.`);
        }
      });
  }

  /** Abre el diálogo de cambio de estado (HU-006). */
  protected abrirCambioEstado(): void {
    const ticket = this.ticket();

    if (!ticket) {
      return;
    }

    this.dialog
      .open(TicketStatus, {
        data: {
          ticketId: ticket.id,
          codigo: ticket.codigo,
          estadoActual: ticket.estado,
          transicionesPermitidas: ticket.transicionesPermitidas ?? [],
          estados: this.catalogoEstados(),
        },
        width: '520px',
      })
      .afterClosed()
      .subscribe((resultado?: Ticket) => {
        if (resultado) {
          this.aplicarResultado(
            resultado,
            `Ticket ${resultado.codigo}: estado actualizado a «${resultado.estado}».`,
          );
        }
      });
  }

  /** Abre el diálogo de reapertura (HU-010). */
  protected abrirReapertura(): void {
    const ticket = this.ticket();

    if (!ticket) {
      return;
    }

    this.dialog
      .open(TicketReabrir, {
        data: { ticketId: ticket.id, codigo: ticket.codigo, estadoActual: ticket.estado },
        width: '520px',
      })
      .afterClosed()
      .subscribe((resultado?: Ticket) => {
        if (resultado) {
          this.aplicarResultado(resultado, `Ticket ${resultado.codigo} reabierto.`);
        }
      });
  }

  /* --------------------------------------------------------------------- */
  /* Consultas                                                               */
  /* --------------------------------------------------------------------- */

  /** Consulta el ticket y su bitácora. */
  protected cargar(id: string): void {
    this.cargando.set(true);
    this.error.set(null);

    this.ticketService.detalle(id).subscribe({
      next: (ticket) => {
        this.ticket.set(ticket);
        this.cargando.set(false);
        this.cargarCatalogoEstados();
      },
      error: (err: ApiHttpError) => {
        this.error.set(err.message);
        this.cargando.set(false);
      },
    });
  }

  /** Carga el catálogo de estados (traduce el nombre destino a su id). */
  private cargarCatalogoEstados(): void {
    this.catalogosService.estados().subscribe({
      next: (estados) => this.catalogoEstados.set(estados),
      error: () => this.catalogoEstados.set([]),
    });
  }

  /**
   * Aplica el resultado de un diálogo: actualiza el ticket en pantalla,
   * confirma con un aviso y refresca la bitácora.
   *
   * Sólo se llama cuando el diálogo termina **con éxito**: si el servidor
   * rechazó la operación, el diálogo no se cierra y aquí no llega nada, de
   * modo que la vista no se desincroniza.
   */
  private aplicarResultado(ticket: Ticket, mensaje: string): void {
    this.ticket.set(ticket);
    this.snackBar.open(mensaje, 'Cerrar', { duration: 4000 });
    this.refrescoBitacora.update((valor) => valor + 1);
  }
}
