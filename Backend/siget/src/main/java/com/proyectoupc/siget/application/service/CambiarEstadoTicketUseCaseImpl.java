package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.TicketsCommand;
import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.application.port.in.TicketsUseCases;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Clock;
import java.time.Instant;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.NotFoundException;
import com.proyectoupc.siget.application.dto.TicketsCommand.CambiarEstadoCommand;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.CambiarEstadoTicketUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;
import com.proyectoupc.siget.domain.entity.EntradaBitacora;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.enums.TipoBitacora;
import com.proyectoupc.siget.domain.service.PoliticaAccesoTicket;

/**
 * HU-006: cambia el estado del ticket aplicando la matriz de transiciones.
 *
 * Si la transicion no esta permitida, el estado NO cambia y se responde 409
 * (RN-EST-01).
 */
@Service
public class CambiarEstadoTicketUseCaseImpl extends TicketUseCaseSupport
        implements CambiarEstadoTicketUseCase {

    public CambiarEstadoTicketUseCaseImpl(TicketRepository ticketRepository,
                                           BitacoraRepository bitacoraRepository,
                                           ConsultaTransiciones consultaTransiciones,
                                           ConsultaCatalogos consultaCatalogos,
                                           ConsultaUsuarios consultaUsuarios,
                                           Clock clock) {
        super(ticketRepository, bitacoraRepository, consultaTransiciones, consultaCatalogos,
                consultaUsuarios, clock);
    }

    @Override
    @Transactional
    public TicketDetalleDTO ejecutar(ActorAutenticado actor, Long ticketId,
                                     CambiarEstadoCommand comando) {
        Ticket ticket = cargarSiEsVisible(actor, ticketId);

        // RN-EST-02: el tecnico solo opera tickets asignados a el.
        if (!PoliticaAccesoTicket.puedeOperar(actor.rol(), actor.id(), ticket)) {
            throw new AccesoDenegadoException(
                    "Tu rol no tiene permiso para cambiar el estado de este ticket.");
        }

        var destino = consultaCatalogos.estadoPorCodigo(comando.estado())
                .orElseThrow(() -> new NotFoundException("El estado indicado no existe."));

        Instant momento = ahora();
        Long estadoAnteriorId = ticket.getEstado().getId();

        // RN-EST-01: la matriz decide; si no esta permitida, el estado no cambia.
        ticket.cambiarEstado(destino, transicionesPermitidas(actor, ticket),
                comando.comentario(), momento);
        Ticket guardado = ticketRepository.guardar(ticket);

        // RN-EST-07: bitacora del cambio.
        EntradaBitacora entrada = new EntradaBitacora(null, guardado.getId(),
                TipoBitacora.CAMBIO_ESTADO, actor.id(), actor.nombreCompleto(), momento,
                comando.comentario(), estadoAnteriorId, destino.getId(), null, null);
        bitacoraRepository.guardar(entrada);

        return detalle(actor, guardado, bitacoraDe(guardado.getId()));
    }
}
