package com.proyectoupc.siget.infrastructure.persistence.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.proyectoupc.siget.infrastructure.persistence.entity.CategoriaJpaEntity;

/** Repositorio Spring Data de {@code categorias}. */
public interface CategoriaJpaRepository extends JpaRepository<CategoriaJpaEntity, Long> {

    Optional<CategoriaJpaEntity> findByNombreIgnoreCase(String nombre);

    List<CategoriaJpaEntity> findByActivoTrue();
}
