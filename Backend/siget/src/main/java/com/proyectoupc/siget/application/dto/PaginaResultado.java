package com.proyectoupc.siget.application.dto;

import java.util.List;

/**
 * Pagina de resultados de un listado (PLAN.md 7.3).
 *
 * @param content elementos de la pagina actual
 * @param page numero de la pagina actual empezando en 0
 * @param size cantidad de elementos por pagina
 * @param totalElements total de elementos que cumplen los filtros
 * @param totalPages cantidad total de paginas
 * @param sort criterio de ordenamiento aplicado
 */
public record PaginaResultado<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        String sort) {

    public static <T> PaginaResultado<T> de(List<T> content, int page, int size, long total, String sort) {
        int totalPages = size <= 0 ? 0 : (int) Math.ceil((double) total / size);
        return new PaginaResultado<>(content, page, size, total, totalPages, sort);
    }

    public static <T> PaginaResultado<T> vacia(PaginaSolicitud solicitud) {
        return new PaginaResultado<>(List.of(), solicitud.page(), solicitud.size(), 0L, 0, solicitud.sort());
    }
}
