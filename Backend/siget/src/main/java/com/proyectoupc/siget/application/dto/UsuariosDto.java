package com.proyectoupc.siget.application.dto;

import java.time.Instant;
import java.util.Set;

import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;

/**
 * DTOs de la capa de aplicacion del modulo de usuarios.
 */
public final class UsuariosDto {

    private UsuariosDto() {
    }

    /** Usuario tal y como lo expone la API (sin hash de contrasena). */
    public record UsuarioDTO(Long id, String nombres, String apellidos, String email,
                             CodigoRol rol, boolean activo, Instant fechaCreacion,
                             Instant ultimoLogin) {
    }

    public record RolDTO(Long id, CodigoRol codigo, String nombre, String descripcion,
                         Set<CodigoPermiso> permisos) {
    }

    /** Proyeccion para listados y selectores (combo de tecnicos). */
    public record UsuarioResumenDTO(Long id, String nombreCompleto, String email,
                                    CodigoRol rol, boolean activo) {
    }
}
