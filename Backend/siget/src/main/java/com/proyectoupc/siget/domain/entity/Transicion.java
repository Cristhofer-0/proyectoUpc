package com.proyectoupc.siget.domain.entity;

import java.util.Set;

import com.proyectoupc.siget.domain.enums.CodigoRol;

/**
 * Arista del grafo de estados: de un estado se puede pasar a otro si el rol
 * del actor esta entre los permitidos.
 *
 * El par (origen, destino) es unico (PLAN.md 5.1).
 */
public class Transicion {

    private final Long id;
    private final Estado origen;
    private final Estado destino;
    private final Set<CodigoRol> rolesPermitidos;

    public Transicion(Long id, Estado origen, Estado destino, Set<CodigoRol> rolesPermitidos) {
        this.id = id;
        this.origen = origen;
        this.destino = destino;
        this.rolesPermitidos = Set.copyOf(rolesPermitidos);
    }

    public Long getId() {
        return id;
    }

    public Estado getOrigen() {
        return origen;
    }

    public Estado getDestino() {
        return destino;
    }

    public Set<CodigoRol> getRolesPermitidos() {
        return rolesPermitidos;
    }

    public boolean permite(CodigoRol rol) {
        return rolesPermitidos.contains(rol);
    }
}
