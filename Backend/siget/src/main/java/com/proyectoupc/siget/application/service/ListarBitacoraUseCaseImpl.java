package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.application.port.in.TicketsUseCases;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Clock;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.TicketsDto.BitacoraDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ListarBitacoraUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;

/**
 * HU-007: historial del ticket en orden cronologico ascendente (RN-BIT-07).
 */
@Service
public class ListarBitacoraUseCaseImpl extends TicketUseCaseSupport implements ListarBitacoraUseCase {

    public ListarBitacoraUseCaseImpl(TicketRepository ticketRepository,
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
    public List<BitacoraDTO> ejecutar(ActorAutenticado actor, Long ticketId) {
        cargarSiEsVisible(actor, ticketId);
        return bitacoraDe(ticketId).stream().map(this::bitacoraDTO).toList();
    }
}
