package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.TicketsCommand;
import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.application.port.in.TicketsUseCases;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.NotFoundException;
import com.proyectoupc.siget.application.dto.TicketsCommand.RegistrarTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.RegistrarTicketUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.GeneradorCodigoTicket;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;
import com.proyectoupc.siget.domain.entity.EntradaBitacora;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.enums.TipoBitacora;

import java.time.Clock;

/**
 * HU-002: registra un ticket nuevo.
 *
 * El servidor pone el codigo, el estado inicial y los limites de SLA; el
 * cliente solo envia titulo, descripcion, categoria y prioridad (TD-08).
 */
@Service
public class RegistrarTicketUseCaseImpl extends TicketUseCaseSupport implements RegistrarTicketUseCase {

    private final GeneradorCodigoTicket generadorCodigo;

    public RegistrarTicketUseCaseImpl(TicketRepository ticketRepository,
                                      BitacoraRepository bitacoraRepository,
                                      ConsultaTransiciones consultaTransiciones,
                                      ConsultaCatalogos consultaCatalogos,
                                      ConsultaUsuarios consultaUsuarios,
                                      GeneradorCodigoTicket generadorCodigo,
                                      Clock clock) {
        super(ticketRepository, bitacoraRepository, consultaTransiciones, consultaCatalogos,
                consultaUsuarios, clock);
        this.generadorCodigo = generadorCodigo;
    }

    @Override
    @Transactional
    public TicketDetalleDTO ejecutar(ActorAutenticado actor, RegistrarTicketCommand comando) {
        // RN-REG-01
        if (!actor.esSolicitante()) {
            throw new AccesoDenegadoException("Solo el rol Solicitante puede registrar tickets.");
        }

        // RN-REG-02: la categoria y la prioridad deben existir y estar activas.
        Categoria categoria = consultaCatalogos.categoria(comando.categoriaId())
                .orElseThrow(() -> new IllegalArgumentException("Selecciona una categoria valida."));
        if (!categoria.isActivo()) {
            throw new IllegalArgumentException("La categoria seleccionada no esta activa.");
        }
        Prioridad prioridad = consultaCatalogos.prioridad(comando.prioridadId())
                .orElseThrow(() -> new IllegalArgumentException("Selecciona una prioridad valida."));
        if (!prioridad.isActivo()) {
            throw new IllegalArgumentException("La prioridad seleccionada no esta activa.");
        }

        // RN-REG-04: estado inicial del catalogo.
        Estado inicial = estadoInicial()
                .orElseThrow(() -> new NotFoundException("No hay un estado inicial configurado."));

        Instant momento = ahora();
        CodigoTicket codigo = generadorCodigo.generar(momento);

        // RN-REG-05: snapshot de los limites de SLA segun la prioridad.
        Instant limiteRespuesta = momento.plusSeconds(prioridad.getTiempoRespuestaMin() * 60L);
        Instant limiteResolucion = momento.plusSeconds(prioridad.getTiempoResolucionMin() * 60L);

        Ticket ticket = Ticket.registrar(codigo, comando.titulo(), comando.descripcion(),
                categoria.getId(), prioridad.getId(), inicial, actor.id(),
                limiteRespuesta, limiteResolucion, momento);
        Ticket guardado = ticketRepository.guardar(ticket);

        // RN-REG-07: bitacora inicial en la misma transaccion.
        EntradaBitacora entrada = EntradaBitacora.crear(guardado.getId(), TipoBitacora.REGISTRO,
                actor.id(), actor.nombreCompleto(), momento, "Ticket registrado.");
        bitacoraRepository.guardar(entrada);

        return detalle(actor, guardado, List.of(entrada));
    }
}
