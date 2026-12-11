package com.proyectoupc.siget.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.PaginaResultado;
import com.proyectoupc.siget.application.dto.PaginaSolicitud;
import com.proyectoupc.siget.application.dto.UsuariosCommand.ActualizarUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosCommand.CrearUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosDto.RolDTO;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioDTO;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioResumenDTO;
import com.proyectoupc.siget.application.port.out.AuthPorts.PasswordHasher;
import com.proyectoupc.siget.domain.entity.Rol;
import com.proyectoupc.siget.domain.entity.Usuario;
import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.exception.NotFoundException;
import com.proyectoupc.siget.domain.exception.UsuarioConTicketsAbiertosException;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.ConsultaTicketsAbiertos;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.RolRepository;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.UsuarioRepository;
import com.proyectoupc.siget.domain.valueobject.Email;

@ExtendWith(MockitoExtension.class)
class UsuariosUseCaseImplTest {

    private static final Instant AHORA = Instant.parse("2026-12-11T15:00:00Z");

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private RolRepository rolRepository;

    @Mock
    private ConsultaTicketsAbiertos consultaTicketsAbiertos;

    @Mock
    private PasswordHasher passwordHasher;

    private GestionarUsuariosUseCaseImpl gestionarUsuarios;
    private ListarRolesUseCaseImpl listarRoles;
    private ListarTecnicosUseCaseImpl listarTecnicos;

    private final ActorAutenticado admin = new ActorAutenticado(1L, "admin@siget.com",
        "Admin SIGET", CodigoRol.ADMINISTRADOR, Set.of(CodigoPermiso.USUARIO_ADMIN));
    private final ActorAutenticado coordinador = new ActorAutenticado(2L, "coord@siget.com",
        "Coord SIGET", CodigoRol.COORDINADOR, Set.of());
    private final ActorAutenticado solicitante = new ActorAutenticado(3L, "sol@siget.com",
        "Sol SIGET", CodigoRol.SOLICITANTE, Set.of());

    private final Rol rolSolicitante = new Rol(1L, CodigoRol.SOLICITANTE, "Solicitante", "Desc", Set.of());
    private final Rol rolTecnico = new Rol(2L, CodigoRol.TECNICO, "Tecnico", "Desc", Set.of());
    private final Rol rolAdmin = new Rol(4L, CodigoRol.ADMINISTRADOR, "Administrador", "Desc", Set.of());

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(AHORA, ZoneOffset.UTC);
        gestionarUsuarios = new GestionarUsuariosUseCaseImpl(usuarioRepository, rolRepository,
            consultaTicketsAbiertos, passwordHasher, clock);
        listarRoles = new ListarRolesUseCaseImpl(rolRepository);
        listarTecnicos = new ListarTecnicosUseCaseImpl(usuarioRepository);
    }

    @Test
    void creaUsuarioYValidaDuplicadosPasswordYRol() {
        CrearUsuarioCommand cmdValido = new CrearUsuarioCommand("Carlos", "Rojas",
            "Carlos@siget.com", "Password123", 2L, false);

        assertThatThrownBy(() -> gestionarUsuarios.crear(solicitante, cmdValido))
            .isInstanceOf(AccesoDenegadoException.class);

        when(usuarioRepository.buscarPorEmail("carlos@siget.com"))
            .thenReturn(Optional.of(new Usuario(10L, "Carlos", "Rojas",
                Email.de("carlos@siget.com"), "hash", rolTecnico, true, AHORA, null)));
        assertThatThrownBy(() -> gestionarUsuarios.crear(admin, cmdValido))
            .isInstanceOf(BusinessRuleException.class);

        when(usuarioRepository.buscarPorEmail("carlos@siget.com")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> gestionarUsuarios.crear(admin,
            new CrearUsuarioCommand("Carlos", "Rojas", "carlos@siget.com", "corta1", 2L, true)))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> gestionarUsuarios.crear(admin,
            new CrearUsuarioCommand("Carlos", "Rojas", "carlos@siget.com", "sololetras", 2L, true)))
            .isInstanceOf(IllegalArgumentException.class);

        when(rolRepository.buscarPorId(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> gestionarUsuarios.crear(admin,
            new CrearUsuarioCommand("Carlos", "Rojas", "carlos@siget.com", "Password123", 99L, true)))
            .isInstanceOf(IllegalArgumentException.class);

        when(rolRepository.buscarPorId(2L)).thenReturn(Optional.of(rolTecnico));
        when(passwordHasher.hash("Password123")).thenReturn("$2a$10$encriptado");
        when(usuarioRepository.guardar(any())).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            return new Usuario(15L, u.getNombres(), u.getApellidos(), u.getEmail(),
                u.getPasswordHash(), u.getRol(), u.isActivo(), u.getCreadoEn(), null);
        });

        UsuarioDTO creado = gestionarUsuarios.crear(admin, cmdValido);
        assertThat(creado.id()).isEqualTo(15L);
        assertThat(creado.email()).isEqualTo("carlos@siget.com");
        assertThat(creado.rol()).isEqualTo(CodigoRol.TECNICO);
        assertThat(creado.activo()).isFalse();
    }

    @Test
    void actualizaUsuarioYBloqueaCambioRolSiTecnicoTieneTicketsAbiertos() {
        Usuario tecnico = new Usuario(20L, "Luis", "Perez", Email.de("luis@siget.com"),
            "hashViejo", rolTecnico, true, AHORA, null);

        when(usuarioRepository.buscarPorId(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> gestionarUsuarios.actualizar(admin, 99L,
            new ActualizarUsuarioCommand(null, null, null, null, null, null)))
            .isInstanceOf(NotFoundException.class);

        when(usuarioRepository.buscarPorId(20L)).thenReturn(Optional.of(tecnico));
        when(rolRepository.buscarPorId(1L)).thenReturn(Optional.of(rolSolicitante));
        when(consultaTicketsAbiertos.contarAbiertosDe(20L)).thenReturn(2L);

        assertThatThrownBy(() -> gestionarUsuarios.actualizar(admin, 20L,
            new ActualizarUsuarioCommand(null, null, null, null, 1L, null)))
            .isInstanceOf(UsuarioConTicketsAbiertosException.class);

        when(usuarioRepository.buscarPorEmail("luis.nuevo@siget.com")).thenReturn(Optional.empty());
        when(passwordHasher.hash("NuevaClave1")).thenReturn("$2a$10$nuevoHash");
        when(consultaTicketsAbiertos.contarAbiertosDe(20L)).thenReturn(0L);
        when(usuarioRepository.guardar(any())).thenAnswer(inv -> inv.getArgument(0));

        UsuarioDTO actualizado = gestionarUsuarios.actualizar(admin, 20L,
            new ActualizarUsuarioCommand(null, null, "luis.nuevo@siget.com", "NuevaClave1", 1L, false));

        assertThat(actualizado.email()).isEqualTo("luis.nuevo@siget.com");
        assertThat(actualizado.rol()).isEqualTo(CodigoRol.SOLICITANTE);
        assertThat(actualizado.activo()).isFalse();
    }

    @Test
    void protegeAutoDesactivacionUltimoAdminYTecnicoConTicketsAlDesactivar() {
        Usuario adminUnico = new Usuario(1L, "Admin", "SIGET", Email.de("admin@siget.com"),
            "hash", rolAdmin, true, AHORA, null);
        Usuario otroAdmin = new Usuario(30L, "Segundo", "Admin", Email.de("admin2@siget.com"),
            "hash", rolAdmin, true, AHORA, null);
        Usuario tecnicoOcupado = new Usuario(40L, "Tec", "Ocupado", Email.de("tec@siget.com"),
            "hash", rolTecnico, true, AHORA, null);

        when(usuarioRepository.buscarPorId(1L)).thenReturn(Optional.of(adminUnico));
        assertThatThrownBy(() -> gestionarUsuarios.desactivar(admin, 1L))
            .isInstanceOf(BusinessRuleException.class);

        when(usuarioRepository.buscarPorId(30L)).thenReturn(Optional.of(otroAdmin));
        when(usuarioRepository.listar(CodigoRol.ADMINISTRADOR, true, null, 0, 100))
            .thenReturn(List.of(otroAdmin));
        assertThatThrownBy(() -> gestionarUsuarios.desactivar(admin, 30L))
            .isInstanceOf(BusinessRuleException.class);

        when(usuarioRepository.buscarPorId(40L)).thenReturn(Optional.of(tecnicoOcupado));
        when(consultaTicketsAbiertos.contarAbiertosDe(40L)).thenReturn(1L);
        assertThatThrownBy(() -> gestionarUsuarios.desactivar(admin, 40L))
            .isInstanceOf(UsuarioConTicketsAbiertosException.class);

        when(consultaTicketsAbiertos.contarAbiertosDe(40L)).thenReturn(0L);
        gestionarUsuarios.desactivar(admin, 40L);
        assertThat(tecnicoOcupado.isActivo()).isFalse();
        verify(usuarioRepository).guardar(tecnicoOcupado);
    }

    @Test
    void consultaYListaUsuariosRolesYTecnicosActivos() {
        Usuario tecnico = new Usuario(10L, "Ana", "Diaz", Email.de("ana@siget.com"),
            "hash", rolTecnico, true, AHORA, null);
        when(usuarioRepository.buscarPorId(10L)).thenReturn(Optional.of(tecnico));
        when(usuarioRepository.listar(CodigoRol.TECNICO, true, null, 0, 10))
            .thenReturn(List.of(tecnico));
        when(usuarioRepository.contar(CodigoRol.TECNICO, true, null)).thenReturn(1L);

        UsuarioDTO encontrado = gestionarUsuarios.obtener(admin, 10L);
        assertThat(encontrado.nombres()).isEqualTo("Ana");

        PaginaResultado<UsuarioDTO> pagina = gestionarUsuarios.listar(admin, CodigoRol.TECNICO,
            true, null, PaginaSolicitud.de(0, 10, "nombres,asc"));
        assertThat(pagina.totalElements()).isEqualTo(1L);
        assertThat(pagina.content()).hasSize(1);

        assertThatThrownBy(() -> listarRoles.ejecutar(solicitante))
            .isInstanceOf(AccesoDenegadoException.class);
        when(rolRepository.listar()).thenReturn(List.of(rolSolicitante, rolTecnico));
        List<RolDTO> roles = listarRoles.ejecutar(admin);
        assertThat(roles).hasSize(2);

        assertThatThrownBy(() -> listarTecnicos.ejecutar(solicitante))
            .isInstanceOf(AccesoDenegadoException.class);
        when(usuarioRepository.listar(CodigoRol.TECNICO, true, null, 0, 100))
            .thenReturn(List.of(tecnico));
        List<UsuarioResumenDTO> tecnicos = listarTecnicos.ejecutar(coordinador);
        assertThat(tecnicos).hasSize(1);
        assertThat(tecnicos.get(0).nombreCompleto()).isEqualTo("Ana Diaz");
    }
}
