package com.proyectoupc.siget.application.dto;

import java.util.Set;

import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;

/**
 * DTOs de la capa de aplicacion del modulo de autenticacion (HU-001).
 */
public final class AuthDto {

    private AuthDto() {
    }

    public record Credenciales(String email, String password) {
    }

    /** Sesion devuelta por el login (PLAN.md 7.2). */
    public record SesionDTO(String accessToken, String tokenType, long expiresIn,
                            UsuarioSesionDTO usuario) {
    }

    /** Usuario y permisos para que el cliente construya su menu (RN-AUT-07). */
    public record UsuarioSesionDTO(Long id, String nombreCompleto, String email, CodigoRol rol,
                                   Set<CodigoPermiso> permisos) {
    }

    /** Datos que necesita la autenticacion (incluye el hash, nunca sale a la API). */
    public record UsuarioAutenticable(Long id, String email, String nombreCompleto, CodigoRol rol,
                                      Set<CodigoPermiso> permisos, boolean activo,
                                      String passwordHash) {
    }
}
