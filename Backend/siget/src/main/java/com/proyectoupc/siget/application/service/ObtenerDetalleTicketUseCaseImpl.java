package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.application.port.in.TicketsUseCases;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Clock;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ObtenerDetalleTicketUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;

/**
 * HU-004: detalle del ticket con bitacora, SLA y acciones permitidas.
 */
@Service
public class ObtenerDetalleTicketUseCaseImpl extends TicketUseCaseSupport
        implements ObtenerDetalleTicketUseCase {

    public ObtenerDetalleTicketUseCaseImpl(TicketRepository ticketRepository,
                                            BitacoraRepository bitacoraRepository,
                                            ConsultaTransiciones consultaTransiciones,
                                            ConsultaCatalogos consultaCatalogos,
                                            ConsultaUsuarios consultaUsuarios,
                                            Clock clock) {
        super(ticketRepository, bitacoraRepository, consultaTransiciones, consultaCatalogos,
                consultaUsuarios, clock);
    }

    @Override
    @Transactional(readOnly = true)
    public TicketDetalleDTO ejecutar(ActorAutenticado actor, Long ticketId) {
        var ticket = cargarSiEsVisible(actor, ticketId);
        return detalle(actor, ticket, bitacoraDe(ticketId));
    }
}
