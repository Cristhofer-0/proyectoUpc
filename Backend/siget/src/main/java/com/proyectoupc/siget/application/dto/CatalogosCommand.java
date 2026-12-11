package com.proyectoupc.siget.application.dto;

/**
 * Comandos de escritura de catalogos (HU-008).
 */
public final class CatalogosCommand {

    private CatalogosCommand() {
    }

    public record CategoriaCommand(String nombre, String descripcion, Boolean activo) {
    }

    public record PrioridadCommand(String nombre, int nivel, Integer tiempoRespuestaMin,
                                   Integer tiempoResolucionMin, String descripcion, Boolean activo) {
    }

    public record EstadoCommand(String nombre, String descripcion, String color, Integer orden,
                                Boolean activo) {
    }
}
