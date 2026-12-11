package com.proyectoupc.siget.api.controller;

import java.time.LocalDate;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.ReportesDto.IndicadoresDTO;
import com.proyectoupc.siget.application.port.in.ReportesUseCases.ObtenerIndicadoresUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/**
 * HU-009: tablero de indicadores.
 */
@RestController
@RequestMapping("/api/reportes")
@Tag(name = "Reportes")
public class ReporteController {

    private final ObtenerIndicadoresUseCase indicadores;

    public ReporteController(ObtenerIndicadoresUseCase indicadores) {
        this.indicadores = indicadores;
    }

    @GetMapping("/indicadores")
    @Operation(summary = "Calcula los indicadores del area de soporte")
    public ResponseEntity<IndicadoresDTO> indicadores(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(required = false) LocalDate desde,
            @RequestParam(required = false) LocalDate hasta) {
        return ResponseEntity.ok(indicadores.ejecutar(actor, desde, hasta));
    }
}
