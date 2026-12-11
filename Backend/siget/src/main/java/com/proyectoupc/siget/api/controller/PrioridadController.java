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
import com.proyectoupc.siget.application.dto.CatalogosCommand.PrioridadCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.PrioridadDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.PrioridadUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HU-008: CRUD de prioridades.
 */
@RestController
@RequestMapping("/api/prioridades")
@Tag(name = "Catalogos - Prioridades")
public class PrioridadController {

    private final PrioridadUseCase prioridades;

    public PrioridadController(PrioridadUseCase prioridades) {
        this.prioridades = prioridades;
    }

    @GetMapping
    @Operation(summary = "Lista las prioridades")
    public ResponseEntity<List<PrioridadDTO>> listar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(defaultValue = "false") boolean soloActivos) {
        return ResponseEntity.ok(prioridades.listar(actor, soloActivos));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene una prioridad")
    public ResponseEntity<PrioridadDTO> obtener(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(prioridades.obtener(actor, id));
    }

    @PostMapping
    @Operation(summary = "Crea una prioridad")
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
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        prioridades.desactivar(actor, id);
        return ResponseEntity.noContent().build();
    }
}
