package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.TicketsCommand;
import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.application.port.in.TicketsUseCases;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.application.dto.TicketsCommand.ReabrirTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ReabrirTicketUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;
import com.proyectoupc.siget.domain.exception.ReaperturaNoPermitidaException;
import com.proyectoupc.siget.domain.entity.EntradaBitacora;
import com.proyectoupc.siget.domain.enums.TipoBitacora;
import com.proyectoupc.siget.domain.service.PoliticaAccesoTicket;

/**
 * HU-010: reabre un ticket resuelto o cerrado.
 */
@Service
public class ReabrirTicketUseCaseImpl extends TicketUseCaseSupport implements ReabrirTicketUseCase {

    private final int diasReapertura;

    public ReabrirTicketUseCaseImpl(TicketRepository ticketRepository,
                                    BitacoraRepository bitacoraRepository,
                                    ConsultaTransiciones consultaTransiciones,
                                    ConsultaCatalogos consultaCatalogos,
                                    ConsultaUsuarios consultaUsuarios,
                                    @Value("${siget.tickets.dias-reapertura:7}") int diasReapertura,
                                    Clock clock) {
        super(ticketRepository, bitacoraRepository, consultaTransiciones, consultaCatalogos,
                consultaUsuarios, clock);
        this.diasReapertura = diasReapertura;
    }

    @Override
    @Transactional
    public TicketDetalleDTO ejecutar(ActorAutenticado actor, Long ticketId,
                                     ReabrirTicketCommand comando) {
        var ticket = cargarSiEsVisible(actor, ticketId);

        // RN-REA-01: solo el solicitante dueno reabre (403 si no es dueno).
        if (!PoliticaAccesoTicket.puedeReabrir(actor.rol(), actor.id(), ticket)) {
            throw new AccesoDenegadoException("Solo puedes reabrir los tickets que registraste.");
        }

        // RN-REA-02: solo desde RESUELTO o CERRADO y dentro de la ventana.
        if (!esReabrible(ticket)) {
            throw new ReaperturaNoPermitidaException(
                    "No se puede reabrir un ticket en estado \"" + ticket.getEstado().getNombre()
                            + "\"; la reapertura solo aplica a tickets resueltos o cerrados.");
        }
        Instant referencia = ticket.getFechaCierre() != null
                ? ticket.getFechaCierre() : ticket.getFechaResolucion();
        Instant momento = ahora();
        if (referencia != null
                && Duration.between(referencia, momento).toDays() > diasReapertura) {
            throw new ReaperturaNoPermitidaException(
                    "La ventana de " + diasReapertura + " dias para reabrir el ticket ha vencido.");
        }

        // RN-REA-03
        if (comando.motivo() == null || comando.motivo().isBlank()) {
            throw new IllegalArgumentException("El motivo de la reapertura es obligatorio.");
        }

        var reabierto = consultaCatalogos.estadoPorCodigo(CodigoEstado.REABIERTO.codigo())
                .orElseThrow(() -> new ReaperturaNoPermitidaException(
                        "El estado REABIERTO no esta configurado en el catalogo."));

        // RN-REA-04: se conserva el tecnico asignado.
        ticket.reabrir(reabierto, momento);
        var guardado = ticketRepository.guardar(ticket);

        // RN-REA-05
        EntradaBitacora entrada = EntradaBitacora.crear(guardado.getId(), TipoBitacora.REAPERTURA,
                actor.id(), actor.nombreCompleto(), momento, comando.motivo().trim());
        bitacoraRepository.guardar(entrada);

        return detalle(actor, guardado, bitacoraDe(guardado.getId()));
    }
}
