package com.proyectoupc.siget.domain.valueobject;

import java.util.List;

/**
 * Acciones que el actor puede hacer sobre un ticket, calculadas en el servidor
 * (RN-DET-03).
 *
 * El cliente las usa para deshabilitar botones; nunca las recalcula.
 */
public record AccionesPermitidas(
        boolean puedeAsignar,
        boolean puedeCambiarEstado,
        boolean puedeComentar,
        boolean puedeReabrir,
        List<String> transicionesPermitidas) {

    public AccionesPermitidas {
        transicionesPermitidas = List.copyOf(transicionesPermitidas);
    }
}
