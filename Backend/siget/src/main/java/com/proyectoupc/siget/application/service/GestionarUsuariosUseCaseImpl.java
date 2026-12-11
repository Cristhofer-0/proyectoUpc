package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.UsuariosCommand;
import com.proyectoupc.siget.application.dto.UsuariosDto;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases;
import com.proyectoupc.siget.domain.repository.UsuariosPorts;

import java.time.Clock;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.PaginaResultado;
import com.proyectoupc.siget.application.dto.PaginaSolicitud;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.exception.NotFoundException;
import com.proyectoupc.siget.application.dto.UsuariosCommand.ActualizarUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosCommand.CrearUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioDTO;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases.GestionarUsuariosUseCase;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.ConsultaTicketsAbiertos;
import com.proyectoupc.siget.application.port.out.AuthPorts.PasswordHasher;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.RolRepository;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.UsuarioRepository;
import com.proyectoupc.siget.domain.valueobject.Email;
import com.proyectoupc.siget.domain.entity.Rol;
import com.proyectoupc.siget.domain.entity.Usuario;
import com.proyectoupc.siget.domain.exception.UsuarioConTicketsAbiertosException;

/**
 * HU-011: alta, edicion, baja y consulta de usuarios.
 */
@Service
public class GestionarUsuariosUseCaseImpl implements GestionarUsuariosUseCase {

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final ConsultaTicketsAbiertos consultaTicketsAbiertos;
    private final PasswordHasher passwordHasher;
    private final Clock clock;

    public GestionarUsuariosUseCaseImpl(UsuarioRepository usuarioRepository,
                                        RolRepository rolRepository,
                                        ConsultaTicketsAbiertos consultaTicketsAbiertos,
                                        PasswordHasher passwordHasher,
                                        Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.consultaTicketsAbiertos = consultaTicketsAbiertos;
        this.passwordHasher = passwordHasher;
        this.clock = clock;
    }

    @Override
    @Transactional
    public UsuarioDTO crear(ActorAutenticado actor, CrearUsuarioCommand comando) {
        exigirAdministrador(actor);

        Email email = Email.de(comando.correo());
        // RN-USU-02: correo unico.
        if (usuarioRepository.buscarPorEmail(email.valor()).isPresent()) {
            throw new BusinessRuleException(CodigoError.EMAIL_DUPLICADO,
                    "Ya existe un usuario registrado con el correo " + email.valor() + ".");
        }
        // RN-USU-03
        validarPassword(comando.password());

        Rol rol = rolRepository.buscarPorId(comando.rolId())
                .orElseThrow(() -> new IllegalArgumentException("Selecciona un rol valido."));

        Usuario usuario = Usuario.nuevo(comando.nombres(), comando.apellidos(), email,
                passwordHasher.hash(comando.password()), rol, clock.instant());
        if (Boolean.FALSE.equals(comando.activo())) {
            usuario.desactivar();
        }
        return dto(usuarioRepository.guardar(usuario));
    }

    @Override
    @Transactional
    public UsuarioDTO actualizar(ActorAutenticado actor, Long id,
                                 ActualizarUsuarioCommand comando) {
        exigirAdministrador(actor);

        Usuario usuario = usuarioRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("El usuario no existe."));

        if (comando.correo() != null && !comando.correo().isBlank()) {
            Email email = Email.de(comando.correo());
            usuarioRepository.buscarPorEmail(email.valor())
                    .filter(otro -> !otro.getId().equals(id))
                    .ifPresent(otro -> {
                        throw new BusinessRuleException(CodigoError.EMAIL_DUPLICADO,
                                "Ya existe un usuario registrado con el correo " + email.valor() + ".");
                    });
            usuario.cambiarEmail(email);
        }
        if (comando.password() != null && !comando.password().isBlank()) {
            validarPassword(comando.password());
            usuario.cambiarPasswordHash(passwordHasher.hash(comando.password()));
        }
        if (comando.rolId() != null) {
            Rol rol = rolRepository.buscarPorId(comando.rolId())
                    .orElseThrow(() -> new IllegalArgumentException("Selecciona un rol valido."));
            // RN-USU-07: no se quita el rol TECNICO a quien tenga tickets abiertos.
            if (usuario.getRol().getCodigo() == CodigoRol.TECNICO
                    && rol.getCodigo() != CodigoRol.TECNICO
                    && consultaTicketsAbiertos.contarAbiertosDe(id) > 0) {
                throw new UsuarioConTicketsAbiertosException(usuario.getEmail().valor());
            }
            usuario.cambiarRol(rol);
        }
        if (Boolean.FALSE.equals(comando.activo())) {
            desactivar(actor, id);
        }

        return dto(usuarioRepository.guardar(usuario));
    }

    @Override
    @Transactional
    public void desactivar(ActorAutenticado actor, Long id) {
        exigirAdministrador(actor);

        Usuario usuario = usuarioRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("El usuario no existe."));

        // RN-USU-06: no desactivarse a si mismo ni al ultimo administrador.
        if (usuario.getId().equals(actor.id())) {
            throw new BusinessRuleException(CodigoError.ACCESO_DENEGADO,
                    "No puedes desactivar tu propio usuario.");
        }
        if (usuario.getRol().getCodigo() == CodigoRol.ADMINISTRADOR
                && contarAdministradoresActivos() <= 1) {
            throw new BusinessRuleException(CodigoError.ACCESO_DENEGADO,
                    "No se puede desactivar al ultimo administrador activo.");
        }
        // RN-USU-07
        if (usuario.getRol().getCodigo() == CodigoRol.TECNICO
                && consultaTicketsAbiertos.contarAbiertosDe(id) > 0) {
            throw new UsuarioConTicketsAbiertosException(usuario.getEmail().valor());
        }

        usuario.desactivar();
        usuarioRepository.guardar(usuario);
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioDTO obtener(ActorAutenticado actor, Long id) {
        exigirAdministrador(actor);
        return dto(usuarioRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("El usuario no existe.")));
    }

    @Override
    @Transactional(readOnly = true)
    public PaginaResultado<UsuarioDTO> listar(ActorAutenticado actor, CodigoRol rol, Boolean activo,
                                              String texto, PaginaSolicitud pagina) {
        exigirAdministrador(actor);
        List<Usuario> usuarios = usuarioRepository.listar(rol, activo, texto,
                pagina.page() * pagina.size(), pagina.size());
        long total = usuarioRepository.contar(rol, activo, texto);
        return PaginaResultado.de(usuarios.stream().map(this::dto).toList(), pagina.page(),
                pagina.size(), total, pagina.sort());
    }

    private void exigirAdministrador(ActorAutenticado actor) {
        if (!actor.esAdministrador()) {
            throw new AccesoDenegadoException(
                    "Solo el administrador puede realizar esta operacion.");
        }
    }

    private long contarAdministradoresActivos() {
        return usuarioRepository.listar(CodigoRol.ADMINISTRADOR, true, null, 0, 100).size();
    }

    /** RN-USU-03: minimo 8 caracteres con al menos una letra y un numero. */
    private void validarPassword(String password) {
        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException("La contrasena debe tener al menos 8 caracteres.");
        }
        if (!password.matches(".*[A-Za-z].*") || !password.matches(".*\\d.*")) {
            throw new IllegalArgumentException(
                    "La contrasena debe incluir al menos una letra y un numero.");
        }
    }

    private UsuarioDTO dto(Usuario usuario) {
        return new UsuarioDTO(usuario.getId(), usuario.getNombres(), usuario.getApellidos(),
                usuario.getEmail().valor(), usuario.getRol().getCodigo(), usuario.isActivo(),
                usuario.getCreadoEn(), usuario.getUltimoLogin());
    }
}
