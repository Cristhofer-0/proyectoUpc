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
import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;
import com.proyectoupc.siget.application.dto.TicketsCommand.RegistrarBitacoraCommand;
import com.proyectoupc.siget.application.dto.TicketsDto.BitacoraDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.RegistrarBitacoraUseCase;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;
import com.proyectoupc.siget.domain.entity.EntradaBitacora;
import com.proyectoupc.siget.domain.enums.TipoBitacora;
import com.proyectoupc.siget.domain.service.PoliticaAccesoTicket;

/**
 * HU-007: registra un comentario o avance en la bitacora.
 */
@Service
public class RegistrarBitacoraUseCaseImpl extends TicketUseCaseSupport
        implements RegistrarBitacoraUseCase {

    public RegistrarBitacoraUseCaseImpl(TicketRepository ticketRepository,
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
    public BitacoraDTO ejecutar(ActorAutenticado actor, Long ticketId,
                                RegistrarBitacoraCommand comando) {
        var ticket = cargarSiEsVisible(actor, ticketId);

        // RN-BIT-01: escriben el tecnico asignado, el coordinador y el administrador.
        if (!PoliticaAccesoTicket.puedeOperar(actor.rol(), actor.id(), ticket)) {
            throw new AccesoDenegadoException(
                    "Tu rol no tiene permiso para comentar en la bitacora de este ticket.");
        }

        // RN-BIT-05: un ticket cerrado no admite comentarios.
        if (ticket.estaCerrado()) {
            throw new BusinessRuleException(CodigoError.ASIGNACION_INVALIDA,
                    "El ticket esta cerrado; reabrialo para continuar.");
        }

        // RN-BIT-02: comentario obligatorio y tipo valido.
        if (comando.comentario() == null || comando.comentario().isBlank()) {
            throw new IllegalArgumentException("El comentario no puede estar vacio.");
        }
        TipoBitacora tipo = TipoBitacora.valueOf(
                comando.tipo() == null ? "COMENTARIO" : comando.tipo());
        if (tipo != TipoBitacora.COMENTARIO && tipo != TipoBitacora.AVANCE) {
            throw new IllegalArgumentException("El tipo de entrada no es valido.");
        }

        Instant momento = ahora();
        EntradaBitacora entrada = EntradaBitacora.crear(ticketId, tipo, actor.id(),
                actor.nombreCompleto(), momento, comando.comentario().trim());
        EntradaBitacora guardada = bitacoraRepository.guardar(entrada);

        // RN-BIT-06: el primer comentario del equipo marca la primera respuesta.
        if (ticket.getFechaPrimeraRespuesta() == null) {
            ticket.registrarPrimeraRespuesta(momento);
            ticketRepository.guardar(ticket);
        }

        return bitacoraDTO(guardada);
    }
}
