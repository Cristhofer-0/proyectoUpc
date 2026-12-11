package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.domain.entity.Usuario;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.repository.UsuariosPorts;
import com.proyectoupc.siget.infrastructure.persistence.entity.UsuarioJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.mapper.UsuarioMapper;
import com.proyectoupc.siget.infrastructure.persistence.repository.RolJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.UsuarioJpaRepository;

import jakarta.persistence.criteria.JoinType;

/**
 * Adaptador del puerto {@code UsuarioRepository} sobre Spring Data.
 */
@Component
public class UsuarioRepositoryAdapter implements UsuariosPorts.UsuarioRepository {

    private final UsuarioJpaRepository usuarios;
    private final RolJpaRepository roles;

    public UsuarioRepositoryAdapter(UsuarioJpaRepository usuarios, RolJpaRepository roles) {
        this.usuarios = usuarios;
        this.roles = roles;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Usuario> buscarPorId(Long id) {
        return usuarios.findById(id).map(UsuarioMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Usuario> buscarPorEmail(String email) {
        return usuarios.findByEmailIgnoreCase(email).map(UsuarioMapper::aDominio);
    }

    @Override
    @Transactional
    public Usuario guardar(Usuario usuario) {
        if (usuario.getId() == null) {
            UsuarioJpaEntity entidad = new UsuarioJpaEntity();
            UsuarioMapper.aplicar(usuario, entidad);
            entidad.setRol(roles.findById(usuario.getRol().getId())
                    .orElseThrow(() -> new IllegalStateException("El rol no existe.")));
            return UsuarioMapper.aDominio(usuarios.save(entidad));
        }
        UsuarioJpaEntity entidad = usuarios.findById(usuario.getId())
                .orElseThrow(() -> new IllegalStateException("El usuario no existe."));
        UsuarioMapper.aplicar(usuario, entidad);
        if (!entidad.getRol().getId().equals(usuario.getRol().getId())) {
            entidad.setRol(roles.findById(usuario.getRol().getId())
                    .orElseThrow(() -> new IllegalStateException("El rol no existe.")));
        }
        return UsuarioMapper.aDominio(usuarios.save(entidad));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Usuario> listar(CodigoRol rol, Boolean activo, String texto, int offset, int limit) {
        return usuarios.findAll(filtro(rol, activo, texto), PageRequest.of(offset / limit, limit))
                .stream().map(UsuarioMapper::aDominio).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long contar(CodigoRol rol, Boolean activo, String texto) {
        return usuarios.count(filtro(rol, activo, texto));
    }

    private Specification<UsuarioJpaEntity> filtro(CodigoRol rol, Boolean activo, String texto) {
        return (root, query, cb) -> {
            var predicados = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (rol != null) {
                predicados.add(cb.equal(root.join("rol", JoinType.INNER).get("codigo"), rol.name()));
            }
            if (activo != null) {
                predicados.add(cb.equal(root.get("activo"), activo));
            }
            if (texto != null && !texto.isBlank()) {
                String patron = "%" + texto.trim().toLowerCase() + "%";
                predicados.add(cb.or(
                        cb.like(cb.lower(root.get("nombres")), patron),
                        cb.like(cb.lower(root.get("apellidos")), patron),
                        cb.like(cb.lower(root.get("email")), patron)));
            }
            return cb.and(predicados.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
