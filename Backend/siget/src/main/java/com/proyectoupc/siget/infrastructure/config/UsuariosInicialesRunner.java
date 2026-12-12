package com.proyectoupc.siget.infrastructure.config;

import java.time.Clock;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.port.out.AuthPorts.PasswordHasher;
import com.proyectoupc.siget.domain.entity.Rol;
import com.proyectoupc.siget.domain.entity.Usuario;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.RolRepository;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.UsuarioRepository;
import com.proyectoupc.siget.domain.valueobject.Email;

/**
 * Registra usuarios iniciales para cada rol en entornos no productivos
 * ({@code !prod}) si aun no existen, para facilitar las pruebas de inicio de
 * sesion.
 */
@Component
@Profile("!prod")
public class UsuariosInicialesRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(UsuariosInicialesRunner.class);

    private record UsuarioInicial(
            String nombres,
            String apellidos,
            String email,
            String password,
            CodigoRol rol) {
    }

    private static final List<UsuarioInicial> USUARIOS_INICIALES = List.of(
            new UsuarioInicial("Administrador", "SIGET", "admin@admin.com", "admin@admin.com",
                    CodigoRol.ADMINISTRADOR),
            new UsuarioInicial("Coordinador", "SIGET", "coordinador@coordinador.com",
                    "coordinador@coordinador.com", CodigoRol.COORDINADOR),
            new UsuarioInicial("Tecnico", "SIGET", "tecnico@tecnico.com", "tecnico@tecnico.com",
                    CodigoRol.TECNICO),
            new UsuarioInicial("Solicitante", "SIGET", "solicitante@solicitante.com",
                    "solicitante@solicitante.com", CodigoRol.SOLICITANTE)
    );

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordHasher passwordHasher;
    private final Clock clock;

    public UsuariosInicialesRunner(UsuarioRepository usuarioRepository,
                                   RolRepository rolRepository,
                                   PasswordHasher passwordHasher,
                                   Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.passwordHasher = passwordHasher;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (UsuarioInicial seed : USUARIOS_INICIALES) {
            Email email = Email.de(seed.email());
            if (usuarioRepository.buscarPorEmail(email.valor()).isPresent()) {
                continue;
            }
            Rol rol = rolRepository.buscarPorCodigo(seed.rol()).orElse(null);
            if (rol == null) {
                log.warn("No existe el rol {} en el catalogo: no se crea el usuario {}.",
                        seed.rol(), email.valor());
                continue;
            }
            Usuario usuario = Usuario.nuevo(seed.nombres(), seed.apellidos(), email,
                    passwordHasher.hash(seed.password()), rol, clock.instant());
            usuarioRepository.guardar(usuario);
            log.info("Usuario inicial creado: {} ({})", email.valor(), seed.rol());
        }
    }
}
