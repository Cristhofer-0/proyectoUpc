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
import com.proyectoupc.siget.application.dto.CatalogosDto.CategoriaDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.CategoriaUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HU-008: CRUD de categorias.
 */
@RestController
@RequestMapping("/api/categorias")
@Tag(name = "Catalogos - Categorias")
public class CategoriaController {

    private final CategoriaUseCase categorias;

    public CategoriaController(CategoriaUseCase categorias) {
        this.categorias = categorias;
    }

    @GetMapping
    @Operation(summary = "Lista las categorias")
    public ResponseEntity<List<CategoriaDTO>> listar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(defaultValue = "false") boolean soloActivos) {
        return ResponseEntity.ok(categorias.listar(actor, soloActivos));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene una categoria")
    public ResponseEntity<CategoriaDTO> obtener(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(categorias.obtener(actor, id));
    }

    @PostMapping
    @Operation(summary = "Crea una categoria")
    public ResponseEntity<CategoriaDTO> crear(
            @AuthenticationPrincipal ActorAutenticado actor,
            @Valid @RequestBody CategoriaRequest peticion) {
        return ResponseEntity.status(201).body(categorias.crear(actor,
                new com.proyectoupc.siget.application.dto.CatalogosCommand.CategoriaCommand(
                        peticion.nombre(), peticion.descripcion(), peticion.activo())));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualiza una categoria")
    public ResponseEntity<CategoriaDTO> actualizar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody CategoriaRequest peticion) {
        return ResponseEntity.ok(categorias.actualizar(actor, id,
                new com.proyectoupc.siget.application.dto.CatalogosCommand.CategoriaCommand(
                        peticion.nombre(), peticion.descripcion(), peticion.activo())));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Da de baja la categoria (logico)")
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        categorias.desactivar(actor, id);
        return ResponseEntity.noContent().build();
    }
}
