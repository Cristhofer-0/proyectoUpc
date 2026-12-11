package com.proyectoupc.siget.application.dto;

import java.security.Principal;
import java.util.Set;

import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;

/**
 * Actor autenticado que ejecuta una operacion.
 *
 * Viaja desde la capa web hasta los casos de uso sin depender de Spring
 * Security: el dominio decide con estos datos (rol + propietario).
 */
public record ActorAutenticado(
        Long id,
        String email,
        String nombreCompleto,
        CodigoRol rol,
        Set<CodigoPermiso> permisos) implements Principal {

    @Override
    public String getName() {
        return email;
    }

    public boolean tienePermiso(CodigoPermiso permiso) {
        return permisos.contains(permiso);
    }

    /** El administrador puede hacer todo lo que hace el coordinador (D-02). */
    public boolean esCoordinadorOAdmin() {
        return rol == CodigoRol.COORDINADOR || rol == CodigoRol.ADMINISTRADOR;
    }

    public boolean esTecnico() {
        return rol == CodigoRol.TECNICO;
    }

    public boolean esSolicitante() {
        return rol == CodigoRol.SOLICITANTE;
    }

    public boolean esAdministrador() {
        return rol == CodigoRol.ADMINISTRADOR;
    }
}
