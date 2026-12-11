package com.proyectoupc.siget.infrastructure.persistence.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.proyectoupc.siget.infrastructure.persistence.entity.UsuarioJpaEntity;

/**
 * Repositorio Spring Data de {@code usuarios}.
 */
public interface UsuarioJpaRepository extends JpaRepository<UsuarioJpaEntity, Long>,
        JpaSpecificationExecutor<UsuarioJpaEntity> {

    Optional<UsuarioJpaEntity> findByEmailIgnoreCase(String email);

    List<UsuarioJpaEntity> findByRolCodigoAndActivoTrue(String codigo);

    long countByRolCodigoAndActivoTrue(String codigo);
}
