package com.proyectoupc.siget.infrastructure.config;

import java.time.Clock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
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
 * Crea el administrador inicial si no existe ninguno.
 *
 * Las credenciales llegan del entorno ({@code SIGET_ADMIN_EMAIL} y
 * {@code SIGET_ADMIN_PASSWORD}); en el repositorio no hay ninguna credencial
 * (PLAN.md 5.2).
 */
@Component
public class AdminInicialRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicialRunner.class);

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordHasher passwordHasher;
    private final Clock clock;
    private final String email;
    private final String password;

    public AdminInicialRunner(UsuarioRepository usuarioRepository, RolRepository rolRepository,
                              PasswordHasher passwordHasher, Clock clock,
                              @Value("${siget.admin-inicial.email:}") String email,
                              @Value("${siget.admin-inicial.password:}") String password) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.passwordHasher = passwordHasher;
        this.clock = clock;
        this.email = email;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.info("No se define SIGET_ADMIN_EMAIL/PASSWORD: no se crea el administrador inicial.");
            return;
        }
        if (!usuarioRepository.listar(CodigoRol.ADMINISTRADOR, true, null, 0, 1).isEmpty()) {
            log.info("Ya existe un administrador activo: no se crea otro.");
            return;
        }
        Rol rol = rolRepository.buscarPorCodigo(CodigoRol.ADMINISTRADOR).orElse(null);
        if (rol == null) {
            log.warn("No existe el rol ADMINISTRADOR en el catalogo: no se crea el administrador.");
            return;
        }
        Usuario admin = Usuario.nuevo("Administrador", "SIGET", Email.de(email),
                passwordHasher.hash(password), rol, clock.instant());
        usuarioRepository.guardar(admin);
        log.info("Administrador inicial creado para {}", email);
    }
}
