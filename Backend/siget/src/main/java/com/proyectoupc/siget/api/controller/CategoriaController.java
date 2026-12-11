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

import com.proyectoupc.siget.api.dto.ApiRequests.CategoriaRequest;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.ApiError;
import com.proyectoupc.siget.application.dto.CatalogosDto.CategoriaDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.CategoriaUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HU-008: CRUD de categorias.
 */
@RestController
@RequestMapping("/api/categorias")
@Tag(name = "Catalogos - Categorias", description = "Operaciones CRUD de categorias de tickets")
public class CategoriaController {

    private final CategoriaUseCase categorias;

    public CategoriaController(CategoriaUseCase categorias) {
        this.categorias = categorias;
    }

    @GetMapping
    @Operation(summary = "Lista las categorias")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de categorias"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<List<CategoriaDTO>> listar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(defaultValue = "false") boolean soloActivos) {
        return ResponseEntity.ok(categorias.listar(actor, soloActivos));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene una categoria")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Categoria encontrada"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Categoria no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<CategoriaDTO> obtener(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(categorias.obtener(actor, id));
    }

    @PostMapping
    @Operation(summary = "Crea una categoria")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Categoria creada"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Categoria duplicada",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<CategoriaDTO> crear(
            @AuthenticationPrincipal ActorAutenticado actor,
            @Valid @RequestBody CategoriaRequest peticion) {
        return ResponseEntity.status(201).body(categorias.crear(actor,
                new com.proyectoupc.siget.application.dto.CatalogosCommand.CategoriaCommand(
                        peticion.nombre(), peticion.descripcion(), peticion.activo())));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualiza una categoria")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Categoria actualizada"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Categoria no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Nombre de categoria duplicado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<CategoriaDTO> actualizar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody CategoriaRequest peticion) {
        return ResponseEntity.ok(categorias.actualizar(actor, id,
                new com.proyectoupc.siget.application.dto.CatalogosCommand.CategoriaCommand(
                        peticion.nombre(), peticion.descripcion(), peticion.activo())));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Da de baja la categoria (logico)")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Categoria desactivada"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para administrar catalogos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Categoria no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        categorias.desactivar(actor, id);
        return ResponseEntity.noContent().build();
    }
}
