package com.proyectoupc.siget.api.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.proyectoupc.siget.api.dto.ApiRequests.PrioridadRequest;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.ApiError;
import com.proyectoupc.siget.application.dto.CatalogosCommand.PrioridadCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.PrioridadDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.PrioridadUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HU-008: CRUD de prioridades.
 */
@RestController
@RequestMapping("/api/prioridades")
@Tag(name = "Catalogos - Prioridades", description = "Operaciones CRUD de prioridades y tiempos de SLA")
public class PrioridadController {

    private final PrioridadUseCase prioridades;

    public PrioridadController(PrioridadUseCase prioridades) {
        this.prioridades = prioridades;
    }

    @GetMapping
    @Operation(summary = "Lista las prioridades")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de prioridades"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<List<PrioridadDTO>> listar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(defaultValue = "false") boolean soloActivos) {
        return ResponseEntity.ok(prioridades.listar(actor, soloActivos));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene una prioridad")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Prioridad encontrada"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Prioridad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<PrioridadDTO> obtener(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(prioridades.obtener(actor, id));
    }

    @PostMapping
    @Operation(summary = "Crea una prioridad")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Prioridad creada"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Prioridad duplicada",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<PrioridadDTO> crear(
            @AuthenticationPrincipal ActorAutenticado actor,
            @Valid @RequestBody PrioridadRequest peticion) {
        return ResponseEntity.status(201).body(prioridades.crear(actor, new PrioridadCommand(
                peticion.nombre(), peticion.nivel() == null ? 0 : peticion.nivel(),
                peticion.tiempoRespuestaMin(), peticion.tiempoResolucionMin(),
                peticion.descripcion(), peticion.activo())));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualiza una prioridad")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Prioridad actualizada"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Prioridad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Nombre de prioridad duplicado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<PrioridadDTO> actualizar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody PrioridadRequest peticion) {
        return ResponseEntity.ok(prioridades.actualizar(actor, id, new PrioridadCommand(
                peticion.nombre(), peticion.nivel() == null ? 0 : peticion.nivel(),
                peticion.tiempoRespuestaMin(), peticion.tiempoResolucionMin(),
                peticion.descripcion(), peticion.activo())));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Da de baja la prioridad (logico)")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Prioridad desactivada"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Prioridad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        prioridades.desactivar(actor, id);
        return ResponseEntity.noContent().build();
    }
}
