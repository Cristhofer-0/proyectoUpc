package com.proyectoupc.siget.infrastructure.persistence.entity;

import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Entidad JPA de la tabla {@code transiciones}: una arista del grafo de estados.
 */
@Entity
@Table(name = "transiciones")
public class TransicionJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "estado_origen_id", nullable = false)
    private EstadoJpaEntity origen;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "estado_destino_id", nullable = false)
    private EstadoJpaEntity destino;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "transicion_rol",
            joinColumns = @JoinColumn(name = "transicion_id"),
            inverseJoinColumns = @JoinColumn(name = "rol_id"))
    private Set<RolJpaEntity> roles = new HashSet<>();

    public Long getId() {
        return id;
    }

    public EstadoJpaEntity getOrigen() {
        return origen;
    }

    public EstadoJpaEntity getDestino() {
        return destino;
    }

    public Set<RolJpaEntity> getRoles() {
        return roles;
    }
}
