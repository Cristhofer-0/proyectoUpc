package com.proyectoupc.siget.infrastructure.persistence.entity;

import java.time.Instant;

import com.proyectoupc.siget.domain.enums.TipoBitacora;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Entidad JPA de la tabla {@code bitacora}.
 *
 * La tabla es append-only: un trigger de la base de datos rechaza UPDATE y
 * DELETE (RN-BIT-04).
 */
@Entity
@Table(name = "bitacora")
public class BitacoraJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "ticket_id", nullable = false)
    private TicketJpaEntity ticket;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 30)
    private TipoBitacora tipo;

    @ManyToOne
    @JoinColumn(name = "autor_id", nullable = false)
    private UsuarioJpaEntity autor;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    @Column(name = "comentario")
    private String comentario;

    @Column(name = "estado_anterior_id")
    private Long estadoAnteriorId;

    @Column(name = "estado_nuevo_id")
    private Long estadoNuevoId;

    @Column(name = "tecnico_anterior_id")
    private Long tecnicoAnteriorId;

    @Column(name = "tecnico_nuevo_id")
    private Long tecnicoNuevoId;

    @Column(name = "imagen_object_key", length = 300)
    private String imagenObjectKey;

    @Column(name = "imagen_nombre", length = 255)
    private String imagenNombre;

    @Column(name = "imagen_content_type", length = 100)
    private String imagenContentType;

    public Long getId() {
        return id;
    }

    public TicketJpaEntity getTicket() {
        return ticket;
    }

    public TipoBitacora getTipo() {
        return tipo;
    }

    public UsuarioJpaEntity getAutor() {
        return autor;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public String getComentario() {
        return comentario;
    }

    public Long getEstadoAnteriorId() {
        return estadoAnteriorId;
    }

    public Long getEstadoNuevoId() {
        return estadoNuevoId;
    }

    public Long getTecnicoAnteriorId() {
        return tecnicoAnteriorId;
    }

    public Long getTecnicoNuevoId() {
        return tecnicoNuevoId;
    }

    public String getImagenObjectKey() {
        return imagenObjectKey;
    }

    public String getImagenNombre() {
        return imagenNombre;
    }

    public String getImagenContentType() {
        return imagenContentType;
    }

    public void setTipo(TipoBitacora tipo) {
        this.tipo = tipo;
    }

    public void setCreadoEn(Instant creadoEn) {
        this.creadoEn = creadoEn;
    }

    public void setComentario(String comentario) {
        this.comentario = comentario;
    }

    public void setEstadoAnteriorId(Long estadoAnteriorId) {
        this.estadoAnteriorId = estadoAnteriorId;
    }

    public void setEstadoNuevoId(Long estadoNuevoId) {
        this.estadoNuevoId = estadoNuevoId;
    }

    public void setTecnicoAnteriorId(Long tecnicoAnteriorId) {
        this.tecnicoAnteriorId = tecnicoAnteriorId;
    }

    public void setTecnicoNuevoId(Long tecnicoNuevoId) {
        this.tecnicoNuevoId = tecnicoNuevoId;
    }

    public void setTicket(TicketJpaEntity ticket) {
        this.ticket = ticket;
    }

    public void setAutor(UsuarioJpaEntity autor) {
        this.autor = autor;
    }

    public void setImagenObjectKey(String imagenObjectKey) {
        this.imagenObjectKey = imagenObjectKey;
    }

    public void setImagenNombre(String imagenNombre) {
        this.imagenNombre = imagenNombre;
    }

    public void setImagenContentType(String imagenContentType) {
        this.imagenContentType = imagenContentType;
    }
}
