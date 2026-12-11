package com.proyectoupc.siget.infrastructure.persistence.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.proyectoupc.siget.infrastructure.persistence.entity.RolJpaEntity;

/**
 * Repositorio Spring Data de {@code roles}.
 */
public interface RolJpaRepository extends JpaRepository<RolJpaEntity, Long> {

    Optional<RolJpaEntity> findByCodigo(String codigo);
}
