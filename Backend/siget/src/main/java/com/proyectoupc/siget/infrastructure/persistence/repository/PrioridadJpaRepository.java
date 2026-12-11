package com.proyectoupc.siget.infrastructure.persistence.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.proyectoupc.siget.infrastructure.persistence.entity.PrioridadJpaEntity;

/** Repositorio Spring Data de {@code prioridades}. */
public interface PrioridadJpaRepository extends JpaRepository<PrioridadJpaEntity, Long> {

    Optional<PrioridadJpaEntity> findByNombreIgnoreCase(String nombre);

    List<PrioridadJpaEntity> findByActivoTrue();
}
