package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.ReportesDto;
import com.proyectoupc.siget.application.port.in.ReportesUseCases;
import com.proyectoupc.siget.domain.repository.ReportesPorts;

import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ReportesDto.IndicadoresDTO;
import com.proyectoupc.siget.application.port.in.ReportesUseCases.ObtenerIndicadoresUseCase;
import com.proyectoupc.siget.domain.repository.ReportesPorts.IndicadoresRepository;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;

/**
 * HU-009: tablero de indicadores del area de soporte.
 */
@Service
public class ObtenerIndicadoresUseCaseImpl implements ObtenerIndicadoresUseCase {

    private final IndicadoresRepository indicadoresRepository;

    public ObtenerIndicadoresUseCaseImpl(IndicadoresRepository indicadoresRepository) {
        this.indicadoresRepository = indicadoresRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public IndicadoresDTO ejecutar(ActorAutenticado actor, LocalDate desde, LocalDate hasta) {
        if (!actor.esCoordinadorOAdmin()) {
            throw new AccesoDenegadoException(
                    "Solo el coordinador y el administrador pueden consultar los indicadores.");
        }
        // Validacion del rango (PLAN.md 10.3).
        if (desde != null && hasta != null && desde.isAfter(hasta)) {
            throw new IllegalArgumentException("La fecha inicial no puede ser posterior a la final.");
        }
        return indicadoresRepository.calcular(desde, hasta);
    }
}
