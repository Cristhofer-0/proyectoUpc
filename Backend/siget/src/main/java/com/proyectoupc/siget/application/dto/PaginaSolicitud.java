package com.proyectoupc.siget.application.dto;

/**
 * Parametros de paginacion y ordenamiento de un listado (RN-PAG-01).
 *
 * @param page numero de pagina empezando en 0
 * @param size cantidad de elementos por pagina (1..100)
 * @param sort criterio {@code campo,direccion} ({@code asc} o {@code desc});
 *              null usa el orden por defecto del recurso
 */
public record PaginaSolicitud(int page, int size, String sort) {

    public static final int TAMANO_MAXIMO = 100;
    public static final int TAMANO_POR_DEFECTO = 10;

    public PaginaSolicitud {
        if (page < 0) {
            throw new IllegalArgumentException("El numero de pagina no puede ser negativo.");
        }
        if (size < 1 || size > TAMANO_MAXIMO) {
            throw new IllegalArgumentException("El tamano de pagina debe estar entre 1 y " + TAMANO_MAXIMO + ".");
        }
    }

    public static PaginaSolicitud de(int page, Integer size, String sort) {
        return new PaginaSolicitud(page, size == null ? TAMANO_POR_DEFECTO : size, sort);
    }

    /** Direccion del ordenamiento; por defecto descendente. */
    public boolean esAscendente() {
        return sort != null && sort.toLowerCase().endsWith(",asc");
    }

    /** Campo por el que se ordena, sin la direccion. */
    public String campo() {
        if (sort == null || sort.isBlank()) {
            return null;
        }
        int coma = sort.indexOf(',');
        return coma < 0 ? sort.trim() : sort.substring(0, coma).trim();
    }
}
