package com.proyectoupc.siget.application.port.in;

import com.proyectoupc.siget.application.dto.AuthDto;

import com.proyectoupc.siget.application.dto.AuthDto.Credenciales;
import com.proyectoupc.siget.application.dto.AuthDto.SesionDTO;
import com.proyectoupc.siget.application.dto.AuthDto.UsuarioSesionDTO;

/**
 * Puertos de entrada del modulo de autenticacion (HU-001).
 */
public final class AuthUseCases {

    private AuthUseCases() {
    }

    /** Inicio de sesion con correo y contrasena. */
    public interface IniciarSesionUseCase {
        SesionDTO ejecutar(Credenciales credenciales);
    }

    /** Usuario de la sesion vigente, con su rol y permisos (RN-AUT-07). */
    public interface ObtenerUsuarioActualUseCase {
        UsuarioSesionDTO ejecutar(Long usuarioId);
    }
}
