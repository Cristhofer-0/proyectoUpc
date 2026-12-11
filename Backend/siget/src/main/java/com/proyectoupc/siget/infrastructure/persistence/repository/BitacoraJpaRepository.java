package com.proyectoupc.siget.infrastructure.persistence.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.proyectoupc.siget.infrastructure.persistence.entity.BitacoraJpaEntity;

/** Repositorio Spring Data de {@code bitacora}. */
public interface BitacoraJpaRepository extends JpaRepository<BitacoraJpaEntity, Long> {

    List<BitacoraJpaEntity> findByTicketIdOrderByCreadoEnAscIdAsc(Long ticketId);
}
