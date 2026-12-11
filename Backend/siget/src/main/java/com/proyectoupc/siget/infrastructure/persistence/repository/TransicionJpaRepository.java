package com.proyectoupc.siget.infrastructure.persistence.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.proyectoupc.siget.infrastructure.persistence.entity.TransicionJpaEntity;

/** Repositorio Spring Data de {@code transiciones}. */
public interface TransicionJpaRepository extends JpaRepository<TransicionJpaEntity, Long> {
}
