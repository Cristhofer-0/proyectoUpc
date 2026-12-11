package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ReportesDto.ConteoEstadoDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.ConteoPrioridadDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.ConteoTecnicoDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.IndicadoresDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.PeriodoDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.SlaDetalleDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.SlaIndicadoresDTO;
import com.proyectoupc.siget.domain.repository.ReportesPorts;

/**
 * Indicadores agregados en la base de datos: no se cargan tickets para
 * contarlos (PLAN.md 10.3).
 *
 * Usa parametros con nombre porque el rango se repite en la misma clausula.
 */
@Component
public class IndicadoresRepositoryAdapter implements ReportesPorts.IndicadoresRepository {

    private static final ZoneId ZONA = ZoneId.of("America/Lima");

    /** Limite de resolucion efectivo: el limite original mas el tiempo pausado. */
    private static final String LIMITE_EFECTIVO =
            "t.limite_resolucion + (t.tiempo_pausado_seg * interval '1 second')"
                    + " + (COALESCE(EXTRACT(EPOCH FROM (now() - t.pausa_desde)), 0)"
                    + " * interval '1 second')";

    private final NamedParameterJdbcTemplate jdbc;

    public IndicadoresRepositoryAdapter(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(readOnly = true)
    public IndicadoresDTO calcular(LocalDate desde, LocalDate hasta) {
        MapSqlParameterSource params = parametros(desde, hasta);

        long total = jdbc.queryForObject(
                "SELECT count(*) FROM tickets t WHERE " + rango(), params, Long.class);

        long sinAsignar = jdbc.queryForObject(
                "SELECT count(*) FROM tickets t WHERE t.tecnico_id IS NULL AND " + rango(),
                params, Long.class);

        List<ConteoEstadoDTO> porEstado = jdbc.query(
                "SELECT e.codigo, e.nombre, count(*) AS total FROM tickets t "
                        + "JOIN estados e ON e.id = t.estado_id WHERE " + rango()
                        + " GROUP BY e.codigo, e.nombre, e.orden ORDER BY e.orden",
                params, (rs, i) -> new ConteoEstadoDTO(rs.getString("codigo"), rs.getString("nombre"),
                        rs.getLong("total")));

        List<ConteoPrioridadDTO> porPrioridad = jdbc.query(
                "SELECT p.id, p.nombre, count(*) AS total FROM tickets t "
                        + "JOIN prioridades p ON p.id = t.prioridad_id WHERE " + rango()
                        + " GROUP BY p.id, p.nombre, p.nivel ORDER BY p.nivel",
                params, (rs, i) -> new ConteoPrioridadDTO(rs.getLong("id"), rs.getString("nombre"),
                        rs.getLong("total")));

        List<ConteoTecnicoDTO> porTecnico = jdbc.query(
                "SELECT u.id, u.nombres || ' ' || u.apellidos AS nombre, count(*) AS total, "
                        + "count(*) FILTER (WHERE e.es_final = FALSE AND t.fecha_resolucion IS NULL) "
                        + "AS abiertos FROM tickets t JOIN usuarios u ON u.id = t.tecnico_id "
                        + "JOIN estados e ON e.id = t.estado_id WHERE " + rango()
                        + " GROUP BY u.id, u.nombres, u.apellidos ORDER BY total DESC, nombre",
                params, (rs, i) -> new ConteoTecnicoDTO(rs.getLong("id"), rs.getString("nombre"),
                        rs.getLong("total"), rs.getLong("abiertos")));

        Double primeraRespuesta = promedio(
                "SELECT avg(EXTRACT(EPOCH FROM (t.fecha_primera_respuesta - t.creado_en)) / 60) "
                        + "FROM tickets t WHERE " + rango()
                        + " AND t.fecha_primera_respuesta IS NOT NULL", params);

        Double resolucion = promedio(
                "SELECT avg(EXTRACT(EPOCH FROM ((t.fecha_resolucion - t.creado_en "
                        + "- (t.tiempo_pausado_seg * interval '1 second')) / 60))) "
                        + "FROM tickets t WHERE " + rango()
                        + " AND t.fecha_resolucion IS NOT NULL", params);

        return new IndicadoresDTO(new PeriodoDTO(desde, hasta), total, sinAsignar, porEstado,
                porPrioridad, porTecnico, primeraRespuesta, resolucion,
                new SlaIndicadoresDTO(slaRespuesta(params), slaResolucion(params)));
    }

    /** SLA de respuesta: evaluados los que respondieron o los que ya vencieron. */
    private SlaDetalleDTO slaRespuesta(MapSqlParameterSource params) {
        Long evaluados = jdbc.queryForObject(
                "SELECT count(*) FROM tickets t WHERE " + rango()
                        + " AND (t.fecha_primera_respuesta IS NOT NULL OR t.limite_respuesta < now())",
                params, Long.class);
        Long cumplidos = jdbc.queryForObject(
                "SELECT count(*) FROM tickets t WHERE " + rango()
                        + " AND t.fecha_primera_respuesta IS NOT NULL"
                        + " AND t.fecha_primera_respuesta <= t.limite_respuesta",
                params, Long.class);
        return detalle(evaluados, cumplidos);
    }

    /** SLA de resolucion: el limite efectivo suma el tiempo pausado. */
    private SlaDetalleDTO slaResolucion(MapSqlParameterSource params) {
        Long evaluados = jdbc.queryForObject(
                "SELECT count(*) FROM tickets t WHERE " + rango()
                        + " AND (t.fecha_resolucion IS NOT NULL OR " + LIMITE_EFECTIVO + " < now())",
                params, Long.class);
        Long cumplidos = jdbc.queryForObject(
                "SELECT count(*) FROM tickets t WHERE " + rango()
                        + " AND t.fecha_resolucion IS NOT NULL"
                        + " AND t.fecha_resolucion <= " + LIMITE_EFECTIVO,
                params, Long.class);
        return detalle(evaluados, cumplidos);
    }

    private SlaDetalleDTO detalle(Long evaluados, Long cumplidos) {
        long total = evaluados == null ? 0 : evaluados;
        long ok = cumplidos == null ? 0 : cumplidos;
        long vencidos = total - ok;
        double cumplimiento = total == 0 ? 0 : Math.round(ok * 1000.0 / total) / 10.0;
        double vencimiento = total == 0 ? 0 : Math.round(vencidos * 1000.0 / total) / 10.0;
        return new SlaDetalleDTO(total, ok, vencidos, cumplimiento, vencimiento);
    }

    private Double promedio(String sql, MapSqlParameterSource params) {
        Double valor = jdbc.queryForObject(sql, params, Double.class);
        return valor == null ? null : Math.round(valor * 100.0) / 100.0;
    }

    /** Rango inclusivo sobre creadoEn, en la zona de negocio (RN-LIS-03). */
    private String rango() {
        return "( (:desde::timestamptz IS NULL OR t.creado_en >= :desde::timestamptz)"
                + " AND (:hasta::timestamptz IS NULL OR t.creado_en <= :hasta::timestamptz) )";
    }

    private MapSqlParameterSource parametros(LocalDate desde, LocalDate hasta) {
        ZonedDateTime inicio = desde == null ? null : desde.atStartOfDay(ZONA);
        ZonedDateTime fin = hasta == null ? null : hasta.plusDays(1).atStartOfDay(ZONA);
        return new MapSqlParameterSource()
                .addValue("desde", inicio == null ? null : inicio.toInstant())
                .addValue("hasta", fin == null ? null : fin.toInstant().minusNanos(1));
    }
}
