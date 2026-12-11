package com.proyectoupc.siget.infrastructure.persistence.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.proyectoupc.siget.infrastructure.persistence.entity.TicketJpaEntity;

/** Repositorio Spring Data de {@code tickets}. */
public interface TicketJpaRepository extends JpaRepository<TicketJpaEntity, Long>,
        JpaSpecificationExecutor<TicketJpaEntity> {
}
