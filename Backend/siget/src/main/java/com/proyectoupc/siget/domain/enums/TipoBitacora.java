package com.proyectoupc.siget.domain.enums;

/**
 * Tipo de intervencion registrada en la bitacora.
 *
 * La bitacora es append-only: una entrada se crea y nunca se modifica
 * (RN-BIT-04).
 */
public enum TipoBitacora {

    REGISTRO,
    ASIGNACION,
    REASIGNACION,
    CAMBIO_ESTADO,
    COMENTARIO,
    AVANCE,
    REAPERTURA
}
