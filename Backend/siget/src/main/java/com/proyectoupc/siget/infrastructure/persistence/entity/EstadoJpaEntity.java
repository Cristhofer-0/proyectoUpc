package com.proyectoupc.siget.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Entidad JPA de la tabla {@code estados}.
 */
@Entity
@Table(name = "estados")
public class EstadoJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo", nullable = false)
    private String codigo;

    @Column(name = "nombre", nullable = false)
    private String nombre;

    @Column(name = "descripcion")
    private String descripcion;

    @Column(name = "color")
    private String color;

    @Column(name = "orden", nullable = false)
    private int orden;

    @Column(name = "es_inicial", nullable = false)
    private boolean esInicial;

    @Column(name = "es_final", nullable = false)
    private boolean esFinal;

    @Column(name = "pausa_sla", nullable = false)
    private boolean pausaSla;

    @Column(name = "es_sistema", nullable = false)
    private boolean esSistema;

    @Column(name = "activo", nullable = false)
    private boolean activo;

    public Long getId() {
        return id;
    }

    public String getCodigo() {
        return codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public String getColor() {
        return color;
    }

    public int getOrden() {
        return orden;
    }

    public boolean isEsInicial() {
        return esInicial;
    }

    public boolean isEsFinal() {
        return esFinal;
    }

    public boolean isPausaSla() {
        return pausaSla;
    }

    public boolean isEsSistema() {
        return esSistema;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public void setOrden(int orden) {
        this.orden = orden;
    }

    public void setActivo(boolean activo) {
        this.activo = activo;
    }
}
