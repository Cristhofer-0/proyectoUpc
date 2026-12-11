package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.AuthDto;
import com.proyectoupc.siget.application.port.in.AuthUseCases;
import com.proyectoupc.siget.application.port.out.AuthPorts;

import java.time.Clock;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.AuthDto.Credenciales;
import com.proyectoupc.siget.application.dto.AuthDto.SesionDTO;
import com.proyectoupc.siget.application.dto.AuthDto.UsuarioSesionDTO;
import com.proyectoupc.siget.application.port.in.AuthUseCases.IniciarSesionUseCase;
import com.proyectoupc.siget.application.port.in.AuthUseCases.ObtenerUsuarioActualUseCase;
import com.proyectoupc.siget.application.port.out.AuthPorts.ConsultaUsuarioAutenticable;
import com.proyectoupc.siget.application.port.out.AuthPorts.PasswordHasher;
import com.proyectoupc.siget.application.port.out.AuthPorts.TokenProvider;
import com.proyectoupc.siget.domain.exception.CredencialesInvalidasException;
import com.proyectoupc.siget.domain.exception.NotFoundException;

/**
 * HU-001: inicio de sesion y usuario de la sesion.
 */
@Service
public class AuthUseCaseImpl implements IniciarSesionUseCase, ObtenerUsuarioActualUseCase {

    private final ConsultaUsuarioAutenticable consultaUsuario;
    private final PasswordHasher passwordHasher;
    private final TokenProvider tokenProvider;
    private final Clock clock;

    public AuthUseCaseImpl(ConsultaUsuarioAutenticable consultaUsuario,
                           PasswordHasher passwordHasher,
                           TokenProvider tokenProvider,
                           Clock clock) {
        this.consultaUsuario = consultaUsuario;
        this.passwordHasher = passwordHasher;
        this.tokenProvider = tokenProvider;
        this.clock = clock;
    }

    @Override
    @Transactional
    public SesionDTO ejecutar(Credenciales credenciales) {
        if (credenciales == null || credenciales.email() == null
                || credenciales.password() == null) {
            throw new IllegalArgumentException("El correo y la contrasena son obligatorios.");
        }
        String email = credenciales.email().trim().toLowerCase();

        var usuario = consultaUsuario.porEmail(email)
                // RN-AUT-02: mensaje generico, no se revela cual de las dos fallo.
                .orElseThrow(CredencialesInvalidasException::new);

        if (!passwordHasher.verificar(credenciales.password(), usuario.passwordHash())) {
            throw new CredencialesInvalidasException();
        }
        // RN-AUT-02: un usuario inactivo no puede autenticarse.
        if (!usuario.activo()) {
            throw new CredencialesInvalidasException();
        }

        var token = tokenProvider.generar(usuario.id(), usuario.rol(), usuario.permisos());

        return new SesionDTO(token.token(), "Bearer", token.expiraEnSegundos(),
                new UsuarioSesionDTO(usuario.id(), usuario.nombreCompleto(), usuario.email(),
                        usuario.rol(), usuario.permisos()));
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioSesionDTO ejecutar(Long usuarioId) {
        var usuario = consultaUsuario.porId(usuarioId)
                .orElseThrow(() -> new NotFoundException("El usuario no existe."));
        return new UsuarioSesionDTO(usuario.id(), usuario.nombreCompleto(), usuario.email(),
                usuario.rol(), usuario.permisos());
    }
}
