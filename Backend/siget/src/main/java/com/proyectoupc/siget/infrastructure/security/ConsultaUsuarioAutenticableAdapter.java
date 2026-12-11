package com.proyectoupc.siget.infrastructure.security;

import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.AuthDto.UsuarioAutenticable;
import com.proyectoupc.siget.application.port.out.AuthPorts.ConsultaUsuarioAutenticable;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.infrastructure.persistence.repository.UsuarioJpaRepository;

/**
 * Consulta de los datos de autenticacion de un usuario.
 */
@Component
public class ConsultaUsuarioAutenticableAdapter implements ConsultaUsuarioAutenticable {

    private final UsuarioJpaRepository usuarios;

    public ConsultaUsuarioAutenticableAdapter(UsuarioJpaRepository usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<UsuarioAutenticable> porEmail(String email) {
        return usuarios.findByEmailIgnoreCase(email).map(this::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<UsuarioAutenticable> porId(Long id) {
        return usuarios.findById(id).map(this::aDominio);
    }

    private UsuarioAutenticable aDominio(
            com.proyectoupc.siget.infrastructure.persistence.entity.UsuarioJpaEntity entidad) {
        return new UsuarioAutenticable(entidad.getId(), entidad.getEmail(),
                entidad.getNombres() + " " + entidad.getApellidos(),
                CodigoRol.valueOf(entidad.getRol().getCodigo()),
                entidad.getRol().permisosDominio(), entidad.isActivo(), entidad.getPasswordHash());
    }
}
