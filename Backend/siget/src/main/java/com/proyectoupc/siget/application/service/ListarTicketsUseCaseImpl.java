package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.application.port.in.TicketsUseCases;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Clock;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.PaginaResultado;
import com.proyectoupc.siget.application.dto.CriterioListadoTickets;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketResumenDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ListarTicketsUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;
import com.proyectoupc.siget.domain.entity.Ticket;

/**
 * HU-003 / HU-012: listado de tickets con filtros, alcance por rol,
 * ordenamiento y paginacion.
 */
@Service
public class ListarTicketsUseCaseImpl extends TicketUseCaseSupport implements ListarTicketsUseCase {

    public ListarTicketsUseCaseImpl(TicketRepository ticketRepository,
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
    public PaginaResultado<TicketResumenDTO> ejecutar(ActorAutenticado actor,
                                                       CriterioListadoTickets criterio) {
        CriterioListadoTickets efectivo = aplicarAlcance(actor, criterio);

        int pagina = efectivo.pagina().page();
        int tamano = efectivo.pagina().size();
        List<Ticket> tickets = ticketRepository.listar(efectivo, pagina * tamano, tamano);
        long total = ticketRepository.contar(efectivo);

        List<TicketResumenDTO> resumenes = tickets.stream().map(this::resumen).toList();
        return PaginaResultado.de(resumenes, pagina, tamano, total, efectivo.pagina().sort());
    }

    /**
     * RN-LIS-01: el solicitante solo ve los suyos y el tecnico solo los
     * asignados a el; el coordinador y el administrador ven todos.
     */
    private CriterioListadoTickets aplicarAlcance(ActorAutenticado actor,
                                                   CriterioListadoTickets criterio) {
        if (actor.esSolicitante()) {
            return criterio.conAlcance(actor.id(), null);
        }
        if (actor.esTecnico()) {
            return criterio.conAlcance(null, actor.id());
        }
        return criterio.conAlcance(null, null);
    }
}
