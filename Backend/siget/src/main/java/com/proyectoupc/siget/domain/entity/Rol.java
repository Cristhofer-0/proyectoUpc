package com.proyectoupc.siget.domain.entity;

import java.util.Set;

import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;

/**
 * Rol del sistema y sus permisos.
 *
 * Los codigos de permiso son un vocabulario cerrado ({@link CodigoPermiso}); el
 * catalogo de la tabla {@code permisos} aporta la descripcion legible.
 */
public class Rol {

    private final Long id;
    private final CodigoRol codigo;
    private final String nombre;
    private final String descripcion;
    private final Set<CodigoPermiso> permisos;

    public Rol(Long id, CodigoRol codigo, String nombre, String descripcion,
               Set<CodigoPermiso> permisos) {
        this.id = id;
        this.codigo = codigo;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.permisos = Set.copyOf(permisos);
    }

    public Long getId() {
        return id;
    }

    public CodigoRol getCodigo() {
        return codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public Set<CodigoPermiso> getPermisos() {
        return permisos;
    }

    public boolean tienePermiso(CodigoPermiso permiso) {
        return permisos.contains(permiso);
    }
}
