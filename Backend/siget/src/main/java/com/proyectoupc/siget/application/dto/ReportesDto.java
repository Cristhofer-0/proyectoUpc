package com.proyectoupc.siget.application.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Indicadores del tablero de reportes (PLAN.md 10.2).
 *
 * Los promedios y porcentajes se devuelven en null cuando no hay tickets
 * evaluados en el periodo.
 */
public final class ReportesDto {

    private ReportesDto() {
    }

    public record PeriodoDTO(LocalDate desde, LocalDate hasta) {
    }

    public record ConteoEstadoDTO(String codigo, String nombre, long total) {
    }

    public record ConteoPrioridadDTO(Long id, String nombre, long total) {
    }

    public record ConteoTecnicoDTO(Long tecnicoId, String nombre, long total, long abiertos) {
    }

    public record SlaDetalleDTO(long evaluados, long cumplidos, long vencidos,
                                double porcentajeCumplimiento, double porcentajeVencimiento) {
    }

    public record SlaIndicadoresDTO(SlaDetalleDTO respuesta, SlaDetalleDTO resolucion) {
    }

    public record IndicadoresDTO(PeriodoDTO periodo, long totalTickets, long sinAsignar,
                                 List<ConteoEstadoDTO> porEstado,
                                 List<ConteoPrioridadDTO> porPrioridad,
                                 List<ConteoTecnicoDTO> porTecnico,
                                 Double tiempoPromedioPrimeraRespuestaMin,
                                 Double tiempoPromedioResolucionMin,
                                 SlaIndicadoresDTO sla) {
    }
}
