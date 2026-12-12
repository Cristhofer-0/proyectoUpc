package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.domain.repository.TicketsPorts;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.exception.NotFoundException;
import com.proyectoupc.siget.application.dto.TicketsDto.AccionesPermitidasDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.BitacoraDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.CategoriaDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.EstadoDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.PrioridadDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.SlaDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketResumenDTO;
import com.proyectoupc.siget.domain.repository.TicketsPorts.BitacoraRepository;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaCatalogos;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaTransiciones;
import com.proyectoupc.siget.domain.repository.TicketsPorts.ConsultaUsuarios;
import com.proyectoupc.siget.domain.repository.TicketsPorts.TicketRepository;
import com.proyectoupc.siget.domain.entity.EntradaBitacora;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.service.CalculadoraSla;
import com.proyectoupc.siget.domain.service.FlujoEstados;
import com.proyectoupc.siget.domain.service.PoliticaAccesoTicket;

/**
 * Base de los casos de uso de tickets: carga del agregado, alcance por rol y
 * traduccion del agregado a DTO.
 *
 * Concentra lo que es igual para todos los casos de uso.
 */
@Service
abstract class TicketUseCaseSupport {

    protected final TicketRepository ticketRepository;
    protected final BitacoraRepository bitacoraRepository;
    protected final ConsultaTransiciones consultaTransiciones;
    protected final ConsultaCatalogos consultaCatalogos;
    protected final ConsultaUsuarios consultaUsuarios;
    protected final Clock clock;

    protected TicketUseCaseSupport(TicketRepository ticketRepository,
                                   BitacoraRepository bitacoraRepository,
                                   ConsultaTransiciones consultaTransiciones,
                                   ConsultaCatalogos consultaCatalogos,
                                   ConsultaUsuarios consultaUsuarios,
                                   Clock clock) {
        this.ticketRepository = ticketRepository;
        this.bitacoraRepository = bitacoraRepository;
        this.consultaTransiciones = consultaTransiciones;
        this.consultaCatalogos = consultaCatalogos;
        this.consultaUsuarios = consultaUsuarios;
        this.clock = clock;
    }

    protected Instant ahora() {
        return clock.instant();
    }

    /** Carga el ticket o responde 404. */
    protected Ticket cargar(Long ticketId) {
        return ticketRepository.buscarPorId(ticketId)
                .orElseThrow(() -> new NotFoundException("El ticket solicitado no existe."));
    }

    /** RN-DET-01: existe pero fuera del alcance del rol -> 403. */
    protected Ticket cargarSiEsVisible(ActorAutenticado actor, Long ticketId) {
        Ticket ticket = cargar(ticketId);
        if (!PoliticaAccesoTicket.puedeVer(actor.rol(), actor.id(), ticket)) {
            throw new AccesoDenegadoException("No tienes permiso para consultar este ticket.");
        }
        return ticket;
    }

    /** Matriz de transiciones completa. */
    protected List<Transicion> transiciones() {
        return consultaTransiciones.todas();
    }

    /** Transiciones que el actor puede ejecutar sobre el estado actual. */
    protected List<Transicion> transicionesPermitidas(ActorAutenticado actor, Ticket ticket) {
        if (actor.esTecnico() && !ticket.estaAsignadoA(actor.id())) {
            // El tecnico solo opera sobre los tickets asignados a el (RN-EST-02).
            return List.of();
        }
        return FlujoEstados.permitidasParaCambioDeEstado(ticket.getEstado(), transiciones(),
                actor.rol());
    }

    /** Estado en version reducida para las respuestas. */
    protected EstadoDTO estadoDTO(Estado estado) {
        return new EstadoDTO(estado.getCodigo(), estado.getNombre(), estado.getColor());
    }

    protected CategoriaDTO categoriaDTO(Categoria categoria) {
        return new CategoriaDTO(categoria.getId(), categoria.getNombre());
    }

    protected PrioridadDTO prioridadDTO(Prioridad prioridad) {
        return new PrioridadDTO(prioridad.getId(), prioridad.getNombre(), prioridad.getNivel());
    }

    protected Optional<Estado> estadoInicial() {
        return consultaCatalogos.estadoInicial();
    }

    /** Traduce el agregado a la fila del listado. */
    protected TicketResumenDTO resumen(Ticket ticket) {
        Instant momento = ahora();
        return new TicketResumenDTO(
                ticket.getId(),
                ticket.getCodigo().valor(),
                ticket.getTitulo(),
                estadoDTO(ticket.getEstado()),
                ticket.getCategoriaId() == null ? null
                        : consultaCatalogos.categoria(ticket.getCategoriaId())
                                .map(this::categoriaDTO).orElse(null),
                ticket.getPrioridadId() == null ? null
                        : consultaCatalogos.prioridad(ticket.getPrioridadId())
                                .map(this::prioridadDTO).orElse(null),
                ticket.getSolicitanteId() == null ? null
                        : consultaUsuarios.resumen(ticket.getSolicitanteId()).orElse(null),
                ticket.getTecnicoId() == null ? null
                        : consultaUsuarios.resumen(ticket.getTecnicoId()).orElse(null),
                ticket.getCreadoEn(),
                ticket.getActualizadoEn(),
                ticket.getLimiteRespuesta(),
                ticket.getLimiteResolucion(),
                slaDTO(ticket, momento));
    }

    protected SlaDTO slaDTO(Ticket ticket, Instant momento) {
        var sla = CalculadoraSla.calcular(ticket, momento);
        return new SlaDTO(sla.respuestaCumplida(), sla.resolucionCumplida(),
                sla.respuestaVencida(), sla.resolucionVencida());
    }

    /** Traduce el agregado al detalle con bitacora y acciones permitidas. */
    protected TicketDetalleDTO detalle(ActorAutenticado actor, Ticket ticket,
                                       List<EntradaBitacora> bitacora) {
        List<Transicion> permitidas = transicionesPermitidas(actor, ticket);
        boolean puedeOperar = PoliticaAccesoTicket.puedeOperar(actor.rol(), actor.id(), ticket);
        boolean cerrado = ticket.getEstado().isEsFinal();

        AccionesPermitidasDTO acciones = new AccionesPermitidasDTO(
                PoliticaAccesoTicket.puedeAsignar(actor.rol()),
                puedeOperar && !permitidas.isEmpty(),
                puedeOperar && !cerrado,
                PoliticaAccesoTicket.puedeReabrir(actor.rol(), actor.id(), ticket)
                        && esReabrible(ticket),
                FlujoEstados.codigosDestino(permitidas));

        return new TicketDetalleDTO(
                resumen(ticket),
                ticket.getDescripcion(),
                ticket.getFechaAsignacion(),
                ticket.getFechaPrimeraRespuesta(),
                ticket.getFechaResolucion(),
                ticket.getFechaCierre(),
                ticket.getCantidadReaperturas(),
                acciones,
                bitacora.stream().map(this::bitacoraDTO).toList(),
                ticket.getVersion());
    }

    /** RN-REA-02: solo se reabre desde RESUELTO o CERRADO. */
    protected boolean esReabrible(Ticket ticket) {
        String codigo = ticket.getEstado().getCodigo();
        return CodigoEstado.RESUELTO.codigo().equals(codigo)
                || CodigoEstado.CERRADO.codigo().equals(codigo);
    }

    protected BitacoraDTO bitacoraDTO(EntradaBitacora entrada) {
        TicketsDto.ImagenBitacoraDTO imagen = null;
        if (entrada.imagenObjectKey() != null && !entrada.imagenObjectKey().isBlank()
                && almacenamientoArchivos != null) {
            String url = almacenamientoArchivos.obtenerUrlLectura(entrada.imagenObjectKey());
            if (url != null) {
                imagen = new TicketsDto.ImagenBitacoraDTO(url, entrada.imagenNombre());
            }
        }
        return new BitacoraDTO(
                entrada.id(),
                entrada.tipo().name(),
                entrada.autorId() == null ? null
                        : consultaUsuarios.resumen(entrada.autorId()).orElse(null),
                entrada.creadoEn(),
                entrada.comentario(),
                entrada.estadoAnteriorId() == null ? null
                        : consultaCatalogos.estado(entrada.estadoAnteriorId())
                                .map(this::estadoDTO).orElse(null),
                entrada.estadoNuevoId() == null ? null
                        : consultaCatalogos.estado(entrada.estadoNuevoId())
                                .map(this::estadoDTO).orElse(null),
                entrada.tecnicoAnteriorId() == null ? null
                        : consultaUsuarios.resumen(entrada.tecnicoAnteriorId()).orElse(null),
                entrada.tecnicoNuevoId() == null ? null
                        : consultaUsuarios.resumen(entrada.tecnicoNuevoId()).orElse(null),
                imagen);
    }

    private com.proyectoupc.siget.application.port.out.AlmacenamientoArchivosPort almacenamientoArchivos;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setAlmacenamientoArchivos(
            com.proyectoupc.siget.application.port.out.AlmacenamientoArchivosPort almacenamientoArchivos) {
        this.almacenamientoArchivos = almacenamientoArchivos;
    }

    /** Bitacora del ticket en orden cronologico ascendente (RN-DET-02). */
    protected List<EntradaBitacora> bitacoraDe(Long ticketId) {
        return bitacoraRepository.listarPorTicket(ticketId);
    }
}
