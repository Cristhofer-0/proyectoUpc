package com.proyectoupc.siget.infrastructure.persistence.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.proyectoupc.siget.infrastructure.persistence.entity.EstadoJpaEntity;

/** Repositorio Spring Data de {@code estados}. */
public interface EstadoJpaRepository extends JpaRepository<EstadoJpaEntity, Long> {

    Optional<EstadoJpaEntity> findByCodigo(String codigo);

    Optional<EstadoJpaEntity> findByEsInicialTrue();

    List<EstadoJpaEntity> findByActivoTrue();
}
