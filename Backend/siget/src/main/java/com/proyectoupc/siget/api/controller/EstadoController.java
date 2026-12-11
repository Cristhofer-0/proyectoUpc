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

import com.proyectoupc.siget.api.dto.ApiRequests.EstadoRequest;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.ApiError;
import com.proyectoupc.siget.application.dto.CatalogosCommand.EstadoCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.EstadoDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.EstadoUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HU-008: CRUD de estados del flujo.
 */
@RestController
@RequestMapping("/api/estados")
@Tag(name = "Catalogos - Estados", description = "Operaciones CRUD de estados del flujo de tickets")
public class EstadoController {

    private final EstadoUseCase estados;

    public EstadoController(EstadoUseCase estados) {
        this.estados = estados;
    }

    @GetMapping
    @Operation(summary = "Lista los estados")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de estados"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<List<EstadoDTO>> listar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(defaultValue = "false") boolean soloActivos) {
        return ResponseEntity.ok(estados.listar(actor, soloActivos));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un estado")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Estado encontrado"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Estado no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<EstadoDTO> obtener(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(estados.obtener(actor, id));
    }

    @PostMapping
    @Operation(summary = "Crea un estado")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Estado creado"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Estado duplicado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<EstadoDTO> crear(
            @AuthenticationPrincipal ActorAutenticado actor,
            @Valid @RequestBody EstadoRequest peticion) {
        return ResponseEntity.status(201).body(estados.crear(actor, new EstadoCommand(
                peticion.nombre(), peticion.descripcion(), peticion.color(), peticion.orden(),
                peticion.activo())));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualiza un estado")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Estado actualizado"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Estado no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Nombre de estado duplicado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<EstadoDTO> actualizar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody EstadoRequest peticion) {
        return ResponseEntity.ok(estados.actualizar(actor, id, new EstadoCommand(
                peticion.nombre(), peticion.descripcion(), peticion.color(), peticion.orden(),
                peticion.activo())));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Da de baja el estado (logico)")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Estado desactivado"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Estado no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        estados.desactivar(actor, id);
        return ResponseEntity.noContent().build();
    }
}
