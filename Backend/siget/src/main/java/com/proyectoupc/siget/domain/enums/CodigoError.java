package com.proyectoupc.siget.domain.enums;

/**
 * Codigo de error estable de la API (PLAN.md 9.2).
 *
 * El cliente usa el {@code code} para decidir (no el texto del mensaje); el
 * estado HTTP viaja ya resuelto para que la capa web no tenga que mapear.
 */
public enum CodigoError {

    VALIDACION_FALLIDA(400),
    CREDENCIALES_INVALIDAS(401),
    TOKEN_INVALIDO(401),
    ACCESO_DENEGADO(403),
    RECURSO_NO_ENCONTRADO(404),
    TRANSICION_NO_PERMITIDA(409),
    REAPERTURA_NO_PERMITIDA(409),
    ASIGNACION_INVALIDA(409),
    EMAIL_DUPLICADO(409),
    CATALOGO_DUPLICADO(409),
    USUARIO_CON_TICKETS_ABIERTOS(409),
    CONFLICTO_CONCURRENCIA(409),
    /** Red de seguridad para violaciones de unicidad que el dominio no detecta. */
    CONFLICTO_INTEGRIDAD(409),
    ERROR_INTERNO(500);

    private final int estado;

    CodigoError(int estado) {
        this.estado = estado;
    }

    public int estado() {
        return estado;
    }
}
