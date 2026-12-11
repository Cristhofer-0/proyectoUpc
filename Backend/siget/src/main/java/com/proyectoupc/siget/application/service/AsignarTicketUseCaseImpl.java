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
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.application.dto.TicketsCommand.AsignarTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.AsignarTicketUseCase;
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
 * HU-005: asigna o reasigna un ticket a un tecnico.
 */
@Service
public class AsignarTicketUseCaseImpl extends TicketUseCaseSupport implements AsignarTicketUseCase {

    public AsignarTicketUseCaseImpl(TicketRepository ticketRepository,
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
                                     AsignarTicketCommand comando) {
        // RN-ASG-01
        if (!PoliticaAccesoTicket.puedeAsignar(actor.rol())) {
            throw new AccesoDenegadoException(
                    "Solo el coordinador y el administrador pueden asignar tickets.");
        }

        Ticket ticket = cargar(ticketId);

        // RN-ASG-02: el destino debe ser un usuario activo con rol TECNICO.
        var tecnico = consultaUsuarios.usuario(comando.tecnicoId())
                .orElseThrow(() -> new IllegalArgumentException("El tecnico indicado no existe."));
        if (!tecnico.activo()) {
            throw new IllegalArgumentException("El tecnico indicado no esta activo.");
        }
        if (tecnico.rol() != CodigoRol.TECNICO) {
            throw new IllegalArgumentException("El usuario indicado no tiene el rol Tecnico.");
        }

        Long tecnicoAnterior = ticket.getTecnicoId();
        Instant momento = ahora();

        // RN-ASG-03/04 y RN-ASG-05: la regla vive en el agregado.
        ticket.asignarA(tecnico.id(), momento);
        Ticket guardado = ticketRepository.guardar(ticket);

        // RN-ASG-05: bitacora con tecnico anterior y nuevo.
        boolean reasignacion = tecnicoAnterior != null;
        EntradaBitacora entrada = new EntradaBitacora(null, guardado.getId(),
                reasignacion ? TipoBitacora.REASIGNACION : TipoBitacora.ASIGNACION,
                actor.id(), actor.nombreCompleto(), momento,
                reasignacion
                        ? "Ticket reasignado al tecnico " + tecnico.nombre() + "."
                        : "Ticket asignado al tecnico " + tecnico.nombre() + ".",
                null, null, tecnicoAnterior, tecnico.id());
        bitacoraRepository.guardar(entrada);

        return detalle(actor, guardado, bitacoraDe(guardado.getId()));
    }
}
