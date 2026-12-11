package com.proyectoupc.siget.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.ReportesDto.IndicadoresDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.PeriodoDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.SlaDetalleDTO;
import com.proyectoupc.siget.application.dto.ReportesDto.SlaIndicadoresDTO;
import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.repository.ReportesPorts.IndicadoresRepository;

@ExtendWith(MockitoExtension.class)
class ObtenerIndicadoresUseCaseImplTest {

    @Mock
    private IndicadoresRepository indicadoresRepository;

    private ObtenerIndicadoresUseCaseImpl useCase;

    private final ActorAutenticado coordinador = new ActorAutenticado(2L, "coord@siget.com",
        "Coordinador", CodigoRol.COORDINADOR, Set.of(CodigoPermiso.REPORTE_VER));
    private final ActorAutenticado solicitante = new ActorAutenticado(3L, "sol@siget.com",
        "Solicitante", CodigoRol.SOLICITANTE, Set.of());

    @BeforeEach
    void setUp() {
        useCase = new ObtenerIndicadoresUseCaseImpl(indicadoresRepository);
    }

    @Test
    void calculaIndicadoresParaCoordinadorOAdministrador() {
        LocalDate desde = LocalDate.of(2026, 12, 1);
        LocalDate hasta = LocalDate.of(2026, 12, 11);
        IndicadoresDTO esperado = new IndicadoresDTO(
            new PeriodoDTO(desde, hasta), 12L, 2L, List.of(), List.of(), List.of(),
            25.5, 140.0,
            new SlaIndicadoresDTO(
                new SlaDetalleDTO(10L, 9L, 1L, 90.0, 10.0),
                new SlaDetalleDTO(8L, 7L, 1L, 87.5, 12.5)));

        when(indicadoresRepository.calcular(desde, hasta)).thenReturn(esperado);

        IndicadoresDTO resultado = useCase.ejecutar(coordinador, desde, hasta);
        assertThat(resultado.totalTickets()).isEqualTo(12L);
        assertThat(resultado.sla().respuesta().porcentajeCumplimiento()).isEqualTo(90.0);
    }

    @Test
    void rechazaAccesoASolicitanteORangoDeFechasInvertido() {
        LocalDate desde = LocalDate.of(2026, 12, 15);
        LocalDate hasta = LocalDate.of(2026, 12, 1);

        assertThatThrownBy(() -> useCase.ejecutar(solicitante, desde, hasta))
            .isInstanceOf(AccesoDenegadoException.class);
        assertThatThrownBy(() -> useCase.ejecutar(coordinador, desde, hasta))
            .isInstanceOf(IllegalArgumentException.class);
    }
}
