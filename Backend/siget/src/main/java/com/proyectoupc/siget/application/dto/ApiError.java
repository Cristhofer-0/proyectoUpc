package com.proyectoupc.siget.application.dto;

import java.time.Instant;
import java.util.List;

/**
 * Formato unico de error de la API (PLAN.md 9.1).
 *
 * @param timestamp momento de la respuesta
 * @param status codigo HTTP
 * @param code codigo de error estable (machine readable)
 * @param message mensaje legible para el usuario
 * @param path ruta que produjo el error
 * @param errors errores por campo; solo se llena en 400
 */
public record ApiError(
        Instant timestamp,
        int status,
        String code,
        String message,
        String path,
        List<ErrorCampo> errors) {

    public record ErrorCampo(String campo, String mensaje) {
    }

    public static ApiError de(int status, String code, String message, String path) {
        return new ApiError(Instant.now(), status, code, message, path, List.of());
    }
}
