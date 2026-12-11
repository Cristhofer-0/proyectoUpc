package com.proyectoupc.siget.infrastructure.persistence.adapter;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.domain.repository.UsuariosPorts;
import com.proyectoupc.siget.infrastructure.persistence.entity.TicketJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.repository.TicketJpaRepository;

import jakarta.persistence.criteria.JoinType;

/**
 * Cuenta los tickets abiertos asignados a un tecnico (RN-USU-07).
 */
@Component
public class ConsultaTicketsAbiertosAdapter implements UsuariosPorts.ConsultaTicketsAbiertos {

    private final TicketJpaRepository tickets;

    public ConsultaTicketsAbiertosAdapter(TicketJpaRepository tickets) {
        this.tickets = tickets;
    }

    @Override
    @Transactional(readOnly = true)
    public long contarAbiertosDe(Long usuarioId) {
        Specification<TicketJpaEntity> filtro = (root, query, cb) -> cb.and(
                cb.equal(root.join("tecnico", JoinType.INNER).get("id"), usuarioId),
                cb.isFalse(root.join("estado", JoinType.INNER).get("esFinal")),
                cb.isNull(root.get("fechaResolucion")));
        return tickets.count(filtro);
    }
}
