package com.proyectoupc.siget.infrastructure.persistence.entity;

import java.time.Instant;

import com.proyectoupc.siget.domain.enums.CodigoEstado;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

/**
 * Entidad JPA de la tabla {@code tickets}.
 *
 * El bloqueo optimista ({@link Version}) evita que dos cambios concurrentes se
 * pisen: el segundo falla con 409 (RN-EST-08).
 */
@Entity
@Table(name = "tickets")
public class TicketJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo", nullable = false)
    private String codigo;

    @Column(name = "titulo", nullable = false)
    private String titulo;

    @Column(name = "descripcion", nullable = false)
    private String descripcion;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "categoria_id", nullable = false)
    private CategoriaJpaEntity categoria;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "prioridad_id", nullable = false)
    private PrioridadJpaEntity prioridad;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "estado_id", nullable = false)
    private EstadoJpaEntity estado;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "solicitante_id", nullable = false)
    private UsuarioJpaEntity solicitante;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "tecnico_id")
    private UsuarioJpaEntity tecnico;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    private Instant actualizadoEn;

    @Column(name = "fecha_asignacion")
    private Instant fechaAsignacion;

    @Column(name = "fecha_primera_respuesta")
    private Instant fechaPrimeraRespuesta;

    @Column(name = "fecha_resolucion")
    private Instant fechaResolucion;

    @Column(name = "fecha_cierre")
    private Instant fechaCierre;

    @Column(name = "limite_respuesta", nullable = false)
    private Instant limiteRespuesta;

    @Column(name = "limite_resolucion", nullable = false)
    private Instant limiteResolucion;

    @Column(name = "pausa_desde")
    private Instant pausaDesde;

    @Column(name = "tiempo_pausado_seg", nullable = false)
    private long tiempoPausadoSeg;

    @Column(name = "cantidad_reaperturas", nullable = false)
    private int cantidadReaperturas;

    @Version
    @Column(name = "version", nullable = false)
    private long version;

    public Long getId() {
        return id;
    }

    public String getCodigo() {
        return codigo;
    }

    public String getTitulo() {
        return titulo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public CategoriaJpaEntity getCategoria() {
        return categoria;
    }

    public PrioridadJpaEntity getPrioridad() {
        return prioridad;
    }

    public EstadoJpaEntity getEstado() {
        return estado;
    }

    public UsuarioJpaEntity getSolicitante() {
        return solicitante;
    }

    public UsuarioJpaEntity getTecnico() {
        return tecnico;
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

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public void setCategoria(CategoriaJpaEntity categoria) {
        this.categoria = categoria;
    }

    public void setPrioridad(PrioridadJpaEntity prioridad) {
        this.prioridad = prioridad;
    }

    public void setSolicitante(UsuarioJpaEntity solicitante) {
        this.solicitante = solicitante;
    }

    public void setCreadoEn(Instant creadoEn) {
        this.creadoEn = creadoEn;
    }

    public void setLimiteRespuesta(Instant limiteRespuesta) {
        this.limiteRespuesta = limiteRespuesta;
    }

    public void setLimiteResolucion(Instant limiteResolucion) {
        this.limiteResolucion = limiteResolucion;
    }

    public void setEstado(EstadoJpaEntity estado) {
        this.estado = estado;
    }

    public void setTecnico(UsuarioJpaEntity tecnico) {
        this.tecnico = tecnico;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }

    public void setFechaAsignacion(Instant fechaAsignacion) {
        this.fechaAsignacion = fechaAsignacion;
    }

    public void setFechaPrimeraRespuesta(Instant fechaPrimeraRespuesta) {
        this.fechaPrimeraRespuesta = fechaPrimeraRespuesta;
    }

    public void setFechaResolucion(Instant fechaResolucion) {
        this.fechaResolucion = fechaResolucion;
    }

    public void setFechaCierre(Instant fechaCierre) {
        this.fechaCierre = fechaCierre;
    }

    public void setPausaDesde(Instant pausaDesde) {
        this.pausaDesde = pausaDesde;
    }

    public void setTiempoPausadoSeg(long tiempoPausadoSeg) {
        this.tiempoPausadoSeg = tiempoPausadoSeg;
    }

    public void setCantidadReaperturas(int cantidadReaperturas) {
        this.cantidadReaperturas = cantidadReaperturas;
    }

    /** Codigo del estado actual, util para las consultas por estado. */
    public String codigoEstado() {
        return CodigoEstado.valueOf(estado.getCodigo()).codigo();
    }
}
