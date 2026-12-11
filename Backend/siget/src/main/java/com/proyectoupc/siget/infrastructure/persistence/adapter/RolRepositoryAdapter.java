package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.domain.entity.Rol;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.repository.UsuariosPorts;
import com.proyectoupc.siget.infrastructure.persistence.mapper.UsuarioMapper;
import com.proyectoupc.siget.infrastructure.persistence.repository.RolJpaRepository;

/**
 * Adaptador del puerto {@code RolRepository} sobre Spring Data.
 */
@Component
public class RolRepositoryAdapter implements UsuariosPorts.RolRepository {

    private final RolJpaRepository roles;

    public RolRepositoryAdapter(RolJpaRepository roles) {
        this.roles = roles;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Rol> buscarPorId(Long id) {
        return roles.findById(id).map(UsuarioMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Rol> buscarPorCodigo(CodigoRol codigo) {
        return roles.findByCodigo(codigo.name()).map(UsuarioMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Rol> listar() {
        return roles.findAll().stream().map(UsuarioMapper::aDominio).toList();
    }
}
