package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Map;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import com.proyectoupc.siget.application.dto.CriterioListadoTickets;
import com.proyectoupc.siget.application.dto.PaginaSolicitud;
import com.proyectoupc.siget.infrastructure.persistence.entity.TicketJpaEntity;

import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;

/**
 * Construccion dinamica de los filtros y el orden del listado de tickets.
 *
 * RN-PAG-02: solo se admiten los campos de la lista blanca, de modo que no se
 * puede inyectar un ordenamiento arbitrario.
 */
public final class TicketSpecifications {

    /** Zona de negocio para los filtros por dia (TD-04). */
    public static final ZoneId ZONA = ZoneId.of("America/Lima");

    private static final Map<String, String> CAMPOS_ORDEN = Map.of(
            "codigo", "codigo",
            "creadoEn", "creadoEn",
            "actualizadoEn", "actualizadoEn",
            "prioridad", "prioridad.nivel",
            "estado", "estado.orden",
            "tecnico", "tecnico.nombres",
            "limiteResolucion", "limiteResolucion");

    private TicketSpecifications() {
    }

    public static Specification<TicketJpaEntity> filtro(CriterioListadoTickets criterio) {
        return (root, query, cb) -> {
            var predicados = new java.util.ArrayList<Predicate>();

            if (criterio.estado() != null && !criterio.estado().isBlank()) {
                predicados.add(cb.equal(root.join("estado", JoinType.INNER).get("codigo"),
                        criterio.estado().trim()));
            }
            if (criterio.prioridadId() != null) {
                predicados.add(cb.equal(root.join("prioridad", JoinType.INNER).get("id"),
                        criterio.prioridadId()));
            }
            if (criterio.categoriaId() != null) {
                predicados.add(cb.equal(root.join("categoria", JoinType.INNER).get("id"),
                        criterio.categoriaId()));
            }
            if (criterio.tecnicoId() != null) {
                predicados.add(cb.equal(root.join("tecnico", JoinType.INNER).get("id"),
                        criterio.tecnicoId()));
            }
            if (Boolean.TRUE.equals(criterio.sinAsignar())) {
                predicados.add(cb.isNull(root.get("tecnico")));
            }
            // RN-LIS-01: alcance por rol.
            if (criterio.soloSolicitante() != null) {
                predicados.add(cb.equal(root.join("solicitante", JoinType.INNER).get("id"),
                        criterio.soloSolicitante()));
            }
            if (criterio.soloTecnico() != null) {
                predicados.add(cb.equal(root.join("tecnico", JoinType.INNER).get("id"),
                        criterio.soloTecnico()));
            }
            // RN-LIS-03: rango inclusivo sobre creadoEn, en la zona de negocio.
            if (criterio.desde() != null) {
                predicados.add(cb.greaterThanOrEqualTo(root.get("creadoEn"), inicio(criterio.desde())));
            }
            if (criterio.hasta() != null) {
                predicados.add(cb.lessThanOrEqualTo(root.get("creadoEn"), fin(criterio.hasta())));
            }
            if (criterio.texto() != null && !criterio.texto().isBlank()) {
                String patron = "%" + criterio.texto().trim().toLowerCase() + "%";
                predicados.add(cb.or(
                        cb.like(cb.lower(root.get("codigo")), patron),
                        cb.like(cb.lower(root.get("titulo")), patron)));
            }
            // SLA vencido: sin primera respuesta en plazo o sin resolucion en plazo.
            if (Boolean.TRUE.equals(criterio.vencido())) {
                Instant ahora = criterio.ahora();
                predicados.add(cb.or(
                        cb.and(cb.isNull(root.get("fechaPrimeraRespuesta")),
                                cb.lessThan(root.get("limiteRespuesta"), ahora)),
                        cb.and(cb.isNull(root.get("fechaResolucion")),
                                cb.lessThan(root.get("limiteResolucion"), ahora))));
            }
            return cb.and(predicados.toArray(new Predicate[0]));
        };
    }

    /** Orden con lista blanca de campos; un campo no admitido responde 400. */
    public static Sort orden(PaginaSolicitud pagina) {
        String campo = pagina.campo();
        if (campo == null) {
            return Sort.by(Sort.Order.desc("creadoEn"));
        }
        String propiedad = CAMPOS_ORDEN.get(campo);
        if (propiedad == null) {
            throw new IllegalArgumentException("El campo de ordenamiento \"" + campo + "\" no es valido.");
        }
        Sort.Order order = pagina.esAscendente()
                ? Sort.Order.asc(propiedad) : Sort.Order.desc(propiedad);
        return Sort.by(order);
    }

    private static Instant inicio(java.time.LocalDate dia) {
        return ZonedDateTime.of(dia.atStartOfDay(), ZONA).toInstant();
    }

    private static Instant fin(java.time.LocalDate dia) {
        return ZonedDateTime.of(dia.plusDays(1).atStartOfDay(), ZONA).toInstant().minusNanos(1);
    }
}
