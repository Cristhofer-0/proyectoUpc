package com.proyectoupc.siget.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Entidad JPA de la tabla {@code prioridades}.
 */
@Entity
@Table(name = "prioridades")
public class PrioridadJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nombre", nullable = false)
    private String nombre;

    @Column(name = "nivel", nullable = false)
    private int nivel;

    @Column(name = "tiempo_respuesta_min", nullable = false)
    private int tiempoRespuestaMin;

    @Column(name = "tiempo_resolucion_min", nullable = false)
    private int tiempoResolucionMin;

    @Column(name = "descripcion")
    private String descripcion;

    @Column(name = "activo", nullable = false)
    private boolean activo;

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public int getNivel() {
        return nivel;
    }

    public int getTiempoRespuestaMin() {
        return tiempoRespuestaMin;
    }

    public int getTiempoResolucionMin() {
        return tiempoResolucionMin;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public void setNivel(int nivel) {
        this.nivel = nivel;
    }

    public void setTiempoRespuestaMin(int tiempoRespuestaMin) {
        this.tiempoRespuestaMin = tiempoRespuestaMin;
    }

    public void setTiempoResolucionMin(int tiempoResolucionMin) {
        this.tiempoResolucionMin = tiempoResolucionMin;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public void setActivo(boolean activo) {
        this.activo = activo;
    }
}
