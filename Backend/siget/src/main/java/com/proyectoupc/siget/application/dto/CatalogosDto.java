package com.proyectoupc.siget.application.dto;

/**
 * DTOs de la capa de aplicacion del modulo de catalogos (HU-008).
 */
public final class CatalogosDto {

    private CatalogosDto() {
    }

    public record CategoriaDTO(Long id, String nombre, String descripcion, boolean activo) {
    }

    public record PrioridadDTO(Long id, String nombre, int nivel, int tiempoRespuestaMin,
                               int tiempoResolucionMin, String descripcion, boolean activo) {
    }

    public record EstadoDTO(Long id, String codigo, String nombre, String descripcion, String color,
                            int orden, boolean esInicial, boolean esFinal, boolean pausaSla,
                            boolean esSistema, boolean activo) {
    }
}
