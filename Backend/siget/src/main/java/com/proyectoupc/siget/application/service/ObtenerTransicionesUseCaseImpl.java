package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.port.in.TicketsUseCases;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Clock;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ObtenerTransicionesUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;
import com.proyectoupc.siget.domain.service.FlujoEstados;

/**
 * HU-006: transiciones disponibles desde el estado actual, ya filtradas por
 * rol y por propiedad del ticket.
 */
@Service
public class ObtenerTransicionesUseCaseImpl extends TicketUseCaseSupport
        implements ObtenerTransicionesUseCase {

    public ObtenerTransicionesUseCaseImpl(TicketRepository ticketRepository,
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
    public List<String> ejecutar(ActorAutenticado actor, Long ticketId) {
        var ticket = cargarSiEsVisible(actor, ticketId);
        return FlujoEstados.codigosDestino(transicionesPermitidas(actor, ticket));
    }
}
