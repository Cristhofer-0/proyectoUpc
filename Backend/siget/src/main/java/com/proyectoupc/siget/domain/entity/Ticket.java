package com.proyectoupc.siget.domain.entity;

import com.proyectoupc.siget.domain.valueobject.CodigoTicket;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.List;

import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.enums.CodigoError;
import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.exception.AsignacionInvalidaException;
import com.proyectoupc.siget.domain.exception.TransicionNoPermitidaException;

/**
 * Agregado raiz del ticket (PLAN.md 4.1).
 *
 * Concentra las reglas del ciclo de vida: asignacion, transicion de estado,
 * pausa del SLA y reapertura. El caso de uso solo coordina; la regla vive aqui
 * (PLAN.md 3.4).
 *
 * Dependencia de tipos con {@code catalogos.domain} (Estado, Transicion): es
 * solo contrato de datos, el acceso a los catalogos pasa por los puertos de
 * salida del modulo de tickets.
 */
public class Ticket {

    private final Long id;
    private final CodigoTicket codigo;
    private final String titulo;
    private final String descripcion;
    private final Long categoriaId;
    private final Long prioridadId;
    private Estado estado;
    private final Long solicitanteId;
    private Long tecnicoId;
    private final Instant creadoEn;
    private Instant actualizadoEn;
    private Instant fechaAsignacion;
    private Instant fechaPrimeraRespuesta;
    private Instant fechaResolucion;
    private Instant fechaCierre;
    private final Instant limiteRespuesta;
    private final Instant limiteResolucion;
    private Instant pausaDesde;
    private long tiempoPausadoSeg;
    private int cantidadReaperturas;
    private long version;

    public Ticket(Long id, CodigoTicket codigo, String titulo, String descripcion,
                  Long categoriaId, Long prioridadId, Estado estado, Long solicitanteId,
                  Long tecnicoId, Instant creadoEn, Instant actualizadoEn,
                  Instant fechaAsignacion, Instant fechaPrimeraRespuesta, Instant fechaResolucion,
                  Instant fechaCierre, Instant limiteRespuesta, Instant limiteResolucion,
                  Instant pausaDesde, long tiempoPausadoSeg, int cantidadReaperturas, long version) {
        this.id = id;
        this.codigo = codigo;
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.categoriaId = categoriaId;
        this.prioridadId = prioridadId;
        this.estado = estado;
        this.solicitanteId = solicitanteId;
        this.tecnicoId = tecnicoId;
        this.creadoEn = creadoEn;
        this.actualizadoEn = actualizadoEn;
        this.fechaAsignacion = fechaAsignacion;
        this.fechaPrimeraRespuesta = fechaPrimeraRespuesta;
        this.fechaResolucion = fechaResolucion;
        this.fechaCierre = fechaCierre;
        this.limiteRespuesta = limiteRespuesta;
        this.limiteResolucion = limiteResolucion;
        this.pausaDesde = pausaDesde;
        this.tiempoPausadoSeg = tiempoPausadoSeg;
        this.cantidadReaperturas = cantidadReaperturas;
        this.version = version;
    }

    /** RN-REG-04/05: estado inicial, sin tecnico y con los limites ya fijados. */
    public static Ticket registrar(CodigoTicket codigo, String titulo, String descripcion,
                                   Long categoriaId, Long prioridadId, Estado inicial,
                                   Long solicitanteId, Instant limiteRespuesta,
                                   Instant limiteResolucion, Instant ahora) {
        return new Ticket(null, codigo, titulo, descripcion, categoriaId, prioridadId, inicial,
                solicitanteId, null, ahora, ahora, null, null, null, null,
                limiteRespuesta, limiteResolucion, null, 0L, 0, 0L);
    }

    /**
     * RN-ASG-05/06: asigna o reasigna. No cambia el estado ni cuenta como
     * primera respuesta.
     */
    public void asignarA(Long nuevoTecnicoId, Instant ahora) {
        if (estado.isEsFinal()) {
            throw new AsignacionInvalidaException(
                    "No se puede asignar un ticket en estado \"" + estado.getNombre() + "\".");
        }
        if (nuevoTecnicoId.equals(tecnicoId)) {
            throw new AsignacionInvalidaException(
                    "El ticket ya esta asignado a ese tecnico.");
        }
        this.tecnicoId = nuevoTecnicoId;
        this.fechaAsignacion = ahora;
        this.actualizadoEn = ahora;
    }

    /**
     * RN-EST-01..07: aplica la transicion si la matriz la permite.
     *
     * @param permitidas transiciones validas para el rol del actor, ya
     *                   filtradas por {@code FlujoEstados}
     */
    public void cambiarEstado(Estado destino, Collection<Transicion> permitidas,
                              String comentario, Instant ahora) {
        if (CodigoEstado.REABIERTO.codigo().equals(destino.getCodigo())) {
            throw new TransicionNoPermitidaException(
                    "El estado REABIERTO solo se alcanza mediante la reapertura del ticket.");
        }

        List<String> codigosPermitidos = permitidas.stream()
                .map(transicion -> transicion.getDestino().getCodigo())
                .toList();
        if (!codigosPermitidos.contains(destino.getCodigo())) {
            throw TransicionNoPermitidaException.entre(estado.getNombre(), destino.getNombre(),
                    codigosPermitidos);
        }

        // RN-EST-03: un ticket NUEVO no avanza sin tecnico asignado.
        if (CodigoEstado.NUEVO.codigo().equals(estado.getCodigo()) && tecnicoId == null) {
            throw new TransicionNoPermitidaException(
                    "El ticket debe tener un tecnico asignado antes de cambiar su estado.");
        }

        // RN-EST-05: comentario obligatorio al pausar el SLA o resolver.
        boolean comentarioObligatorio =
                destino.isPausaSla() || CodigoEstado.RESUELTO.codigo().equals(destino.getCodigo());
        if (comentarioObligatorio && (comentario == null || comentario.isBlank())) {
            throw new BusinessRuleException(CodigoError.VALIDACION_FALLIDA,
                    "El comentario es obligatorio al pasar a \"" + destino.getNombre() + "\".");
        }

        // Pausa del SLA (PLAN.md 4.3): al entrar se marca, al salir se acumula.
        if (estado.isPausaSla() && !destino.isPausaSla() && pausaDesde != null) {
            this.tiempoPausadoSeg += Duration.between(pausaDesde, ahora).getSeconds();
            this.pausaDesde = null;
        }
        if (!estado.isPausaSla() && destino.isPausaSla()) {
            this.pausaDesde = ahora;
        }

        // RN-EST-06: efectos sobre las fechas.
        if (fechaPrimeraRespuesta == null
                && CodigoEstado.NUEVO.codigo().equals(estado.getCodigo())) {
            this.fechaPrimeraRespuesta = ahora;
        }
        if (CodigoEstado.RESUELTO.codigo().equals(destino.getCodigo())) {
            this.fechaResolucion = ahora;
        }
        if (CodigoEstado.CERRADO.codigo().equals(destino.getCodigo())) {
            this.fechaCierre = ahora;
        }

        this.estado = destino;
        this.actualizadoEn = ahora;
    }

    /**
     * RN-REA-04: vuelve a REABIERTO, cuenta la reapertura y deja el ticket
     * sin resolver. El tecnico asignado se conserva.
     */
    public void reabrir(Estado reabierto, Instant ahora) {
        this.estado = reabierto;
        this.cantidadReaperturas++;
        this.fechaCierre = null;
        this.fechaResolucion = null;
        this.actualizadoEn = ahora;
    }

    /** RN-BIT-06: el primer comentario o avance del equipo marca la primera respuesta. */
    public void registrarPrimeraRespuesta(Instant ahora) {
        if (fechaPrimeraRespuesta == null) {
            this.fechaPrimeraRespuesta = ahora;
            this.actualizadoEn = ahora;
        }
    }

    public Long getId() {
        return id;
    }

    public CodigoTicket getCodigo() {
        return codigo;
    }

    public String getTitulo() {
        return titulo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public Long getCategoriaId() {
        return categoriaId;
    }

    public Long getPrioridadId() {
        return prioridadId;
    }

    public Estado getEstado() {
        return estado;
    }

    public Long getSolicitanteId() {
        return solicitanteId;
    }

    public Long getTecnicoId() {
        return tecnicoId;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public Instant getFechaAsignacion() {
        return fechaAsignacion;
    }

    public Instant getFechaPrimeraRespuesta() {
        return fechaPrimeraRespuesta;
    }

    public Instant getFechaResolucion() {
        return fechaResolucion;
    }

    public Instant getFechaCierre() {
        return fechaCierre;
    }

    public Instant getLimiteRespuesta() {
        return limiteRespuesta;
    }

    public Instant getLimiteResolucion() {
        return limiteResolucion;
    }

    public Instant getPausaDesde() {
        return pausaDesde;
    }

    public long getTiempoPausadoSeg() {
        return tiempoPausadoSeg;
    }

    public int getCantidadReaperturas() {
        return cantidadReaperturas;
    }

    public long getVersion() {
        return version;
    }

    public void setVersion(long version) {
        this.version = version;
    }

    public boolean esPropioDe(Long usuarioId) {
        return solicitanteId.equals(usuarioId);
    }

    public boolean estaAsignadoA(Long usuarioId) {
        return usuarioId != null && usuarioId.equals(tecnicoId);
    }

    public boolean estaCerrado() {
        return estado.isEsFinal();
    }

    /**
     * Limite de resolucion efectivo: el limite original mas el tiempo pausado
     * (PLAN.md 4.3).
     */
    public Instant limiteResolucionEfectivo(Instant ahora) {
        long segundosPausa = tiempoPausadoSeg;
        if (pausaDesde != null) {
            segundosPausa += Duration.between(pausaDesde, ahora).getSeconds();
        }
        return limiteResolucion.plusSeconds(segundosPausa);
    }
}
