package com.proyectoupc.siget.domain.repository;

import com.proyectoupc.siget.application.dto.ReportesDto;

import java.time.LocalDate;

import com.proyectoupc.siget.application.dto.ReportesDto.IndicadoresDTO;

/**
 * Puertos de salida del modulo de reportes.
 */
public final class ReportesPorts {

    private ReportesPorts() {
    }

    /**
     * Agregaciones en la base de datos: no se cargan tickets para contarlos
     * (PLAN.md 10.3).
     */
    public interface IndicadoresRepository {
        IndicadoresDTO calcular(LocalDate desde, LocalDate hasta);
    }
}
