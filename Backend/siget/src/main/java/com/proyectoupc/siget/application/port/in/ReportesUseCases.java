package com.proyectoupc.siget.application.port.in;

import com.proyectoupc.siget.application.dto.ReportesDto;

import java.time.LocalDate;

import com.proyectoupc.siget.application.dto.ReportesDto.IndicadoresDTO;
import com.proyectoupc.siget.application.dto.ActorAutenticado;

/**
 * Puertos de entrada del modulo de reportes (HU-009).
 */
public final class ReportesUseCases {

    private ReportesUseCases() {
    }

    /** Tablero de indicadores. Solo coordinador y administrador. */
    public interface ObtenerIndicadoresUseCase {
        IndicadoresDTO ejecutar(ActorAutenticado actor, LocalDate desde, LocalDate hasta);
    }
}
