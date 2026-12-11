package com.proyectoupc.siget.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.proyectoupc.siget.application.dto.AuthDto.Credenciales;
import com.proyectoupc.siget.application.dto.AuthDto.SesionDTO;
import com.proyectoupc.siget.application.dto.AuthDto.UsuarioAutenticable;
import com.proyectoupc.siget.application.dto.AuthDto.UsuarioSesionDTO;
import com.proyectoupc.siget.application.port.out.AuthPorts.ConsultaUsuarioAutenticable;
import com.proyectoupc.siget.application.port.out.AuthPorts.PasswordHasher;
import com.proyectoupc.siget.application.port.out.AuthPorts.TokenProvider;
import com.proyectoupc.siget.application.port.out.AuthPorts.TokenProvider.TokenGenerado;
import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.exception.CredencialesInvalidasException;
import com.proyectoupc.siget.domain.exception.NotFoundException;

@ExtendWith(MockitoExtension.class)
class AuthUseCaseImplTest {

    @Mock
    private ConsultaUsuarioAutenticable consultaUsuario;

    @Mock
    private PasswordHasher passwordHasher;

    @Mock
    private TokenProvider tokenProvider;

    private AuthUseCaseImpl useCase;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(Instant.parse("2026-12-11T15:00:00Z"), ZoneOffset.UTC);
        useCase = new AuthUseCaseImpl(consultaUsuario, passwordHasher, tokenProvider, clock);
    }

    @Test
    void iniciaSesionCorrectamenteYNormalizaCorreo() {
        Set<CodigoPermiso> permisos = Set.of(CodigoPermiso.USUARIO_ADMIN, CodigoPermiso.TICKET_VER_TODOS);
        UsuarioAutenticable admin = new UsuarioAutenticable(1L, "admin@siget.com",
            "Administrador SIGET", CodigoRol.ADMINISTRADOR, permisos, true, "$2a$10$hash");

        when(consultaUsuario.porEmail("admin@siget.com")).thenReturn(Optional.of(admin));
        when(passwordHasher.verificar("Admin1234!", "$2a$10$hash")).thenReturn(true);
        when(tokenProvider.generar(1L, CodigoRol.ADMINISTRADOR, permisos))
            .thenReturn(new TokenGenerado("jwt.token.valido", 3600L));

        SesionDTO sesion = useCase.ejecutar(new Credenciales("  Admin@SIGET.Com ", "Admin1234!"));

        assertThat(sesion.accessToken()).isEqualTo("jwt.token.valido");
        assertThat(sesion.tokenType()).isEqualTo("Bearer");
        assertThat(sesion.expiresIn()).isEqualTo(3600L);
        assertThat(sesion.usuario().id()).isEqualTo(1L);
        assertThat(sesion.usuario().email()).isEqualTo("admin@siget.com");
        assertThat(sesion.usuario().rol()).isEqualTo(CodigoRol.ADMINISTRADOR);
    }

    @Test
    void rechazaCredencialesNulasOIncompletas() {
        assertThatThrownBy(() -> useCase.ejecutar((Credenciales) null))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.ejecutar(new Credenciales(null, "Admin1234!")))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.ejecutar(new Credenciales("admin@siget.com", null)))
            .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rechazaUsuarioInexistentePasswordIncorrectaOUsuarioInactivo() {
        when(consultaUsuario.porEmail("nadie@siget.com")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> useCase.ejecutar(new Credenciales("nadie@siget.com", "Pass1234")))
            .isInstanceOf(CredencialesInvalidasException.class);

        UsuarioAutenticable activo = new UsuarioAutenticable(2L, "user@siget.com",
            "Usuario Prueba", CodigoRol.SOLICITANTE, Set.of(), true, "$2a$10$hash");
        when(consultaUsuario.porEmail("user@siget.com")).thenReturn(Optional.of(activo));
        when(passwordHasher.verificar("Incorrecta1", "$2a$10$hash")).thenReturn(false);
        assertThatThrownBy(() -> useCase.ejecutar(new Credenciales("user@siget.com", "Incorrecta1")))
            .isInstanceOf(CredencialesInvalidasException.class);

        UsuarioAutenticable inactivo = new UsuarioAutenticable(3L, "baja@siget.com",
            "Usuario Baja", CodigoRol.TECNICO, Set.of(), false, "$2a$10$hash");
        when(consultaUsuario.porEmail("baja@siget.com")).thenReturn(Optional.of(inactivo));
        when(passwordHasher.verificar("Pass1234", "$2a$10$hash")).thenReturn(true);
        assertThatThrownBy(() -> useCase.ejecutar(new Credenciales("baja@siget.com", "Pass1234")))
            .isInstanceOf(CredencialesInvalidasException.class);
    }

    @Test
    void obtieneUsuarioActualPorIdYLanzaNotFoundSiNoExiste() {
        UsuarioAutenticable usuario = new UsuarioAutenticable(5L, "tecnico@siget.com",
            "Carlos Rojas", CodigoRol.TECNICO, Set.of(CodigoPermiso.TICKET_CAMBIAR_ESTADO),
            true, "$2a$10$hash");
        when(consultaUsuario.porId(5L)).thenReturn(Optional.of(usuario));
        when(consultaUsuario.porId(99L)).thenReturn(Optional.empty());

        UsuarioSesionDTO dto = useCase.ejecutar(5L);
        assertThat(dto.id()).isEqualTo(5L);
        assertThat(dto.nombreCompleto()).isEqualTo("Carlos Rojas");
        assertThat(dto.rol()).isEqualTo(CodigoRol.TECNICO);

        assertThatThrownBy(() -> useCase.ejecutar(99L))
            .isInstanceOf(NotFoundException.class);
    }
}
