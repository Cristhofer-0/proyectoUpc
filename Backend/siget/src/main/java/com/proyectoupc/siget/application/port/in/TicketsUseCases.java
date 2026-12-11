package com.proyectoupc.siget.application.port.in;

import com.proyectoupc.siget.application.dto.TicketsCommand;
import com.proyectoupc.siget.application.dto.TicketsDto;

import java.util.List;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.PaginaResultado;
import com.proyectoupc.siget.application.dto.CriterioListadoTickets;
import com.proyectoupc.siget.application.dto.TicketsCommand.AsignarTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.CambiarEstadoCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.RegistrarBitacoraCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.RegistrarTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.ReabrirTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsDto.BitacoraDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketResumenDTO;

/**
 * Puertos de entrada del modulo de tickets (casos de uso).
 *
 * Los controllers web solo dependen de estas interfaces (PLAN.md 3.3).
 */
public final class TicketsUseCases {

    private TicketsUseCases() {
    }

    /** HU-002: registra un ticket nuevo con bitacora inicial. */
    public interface RegistrarTicketUseCase {
        TicketDetalleDTO ejecutar(ActorAutenticado actor, RegistrarTicketCommand comando);
    }

    /** HU-003 / HU-012: listado con filtros, alcance por rol y paginacion. */
    public interface ListarTicketsUseCase {
        PaginaResultado<TicketResumenDTO> ejecutar(ActorAutenticado actor,
                                                   CriterioListadoTickets criterio);
    }

    /** HU-004: detalle con bitacora, SLA y acciones permitidas. */
    public interface ObtenerDetalleTicketUseCase {
        TicketDetalleDTO ejecutar(ActorAutenticado actor, Long ticketId);
    }

    /** HU-005: asignacion o reasignacion a un tecnico. */
    public interface AsignarTicketUseCase {
        TicketDetalleDTO ejecutar(ActorAutenticado actor, Long ticketId, AsignarTicketCommand comando);
    }

    /** HU-006: cambio de estado aplicando la matriz de transiciones. */
    public interface CambiarEstadoTicketUseCase {
        TicketDetalleDTO ejecutar(ActorAutenticado actor, Long ticketId, CambiarEstadoCommand comando);
    }

    /** HU-006: transiciones disponibles desde el estado actual. */
    public interface ObtenerTransicionesUseCase {
        List<String> ejecutar(ActorAutenticado actor, Long ticketId);
    }

    /** HU-007: alta de comentario o avance. */
    public interface RegistrarBitacoraUseCase {
        BitacoraDTO ejecutar(ActorAutenticado actor, Long ticketId, RegistrarBitacoraCommand comando);
    }

    /** HU-007: historial cronologico del ticket. */
    public interface ListarBitacoraUseCase {
        List<BitacoraDTO> ejecutar(ActorAutenticado actor, Long ticketId);
    }

    /** HU-010: reapertura de un ticket resuelto o cerrado. */
    public interface ReabrirTicketUseCase {
        TicketDetalleDTO ejecutar(ActorAutenticado actor, Long ticketId, ReabrirTicketCommand comando);
    }
}
