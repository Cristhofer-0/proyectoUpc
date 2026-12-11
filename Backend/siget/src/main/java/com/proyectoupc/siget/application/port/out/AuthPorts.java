package com.proyectoupc.siget.application.port.out;

import com.proyectoupc.siget.application.dto.AuthDto;

import java.util.Optional;
import java.util.Set;

import com.proyectoupc.siget.application.dto.AuthDto.UsuarioAutenticable;
import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;

/**
 * Puertos de salida del modulo de autenticacion.
 */
public final class AuthPorts {

    private AuthPorts() {
    }

    /** Emision de tokens JWT (HS256). */
    public interface TokenProvider {
        TokenGenerado generar(Long usuarioId, CodigoRol rol, Set<CodigoPermiso> permisos);

        /** Token emitido: valor y segundos de validez. */
        record TokenGenerado(String token, long expiraEnSegundos) {
        }
    }

    /** Hash de contrasena (BCrypt). */
    public interface PasswordHasher {
        String hash(String password);

        boolean verificar(String password, String hash);
    }

    /** Consulta de los datos de autenticacion de un usuario. */
    public interface ConsultaUsuarioAutenticable {
        Optional<UsuarioAutenticable> porEmail(String email);

        Optional<UsuarioAutenticable> porId(Long id);
    }
}
