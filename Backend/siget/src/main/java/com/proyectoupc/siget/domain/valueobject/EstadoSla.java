package com.proyectoupc.siget.domain.valueobject;

/**
 * Estado del SLA de un ticket en el momento de la lectura (PLAN.md 7.2).
 *
 * @param respuestaCumplida true si respondio dentro del limite; null si aun
 *                          no hay primera respuesta
 * @param resolucionCumplida true si resolvio dentro del limite efectivo;
 *                           null si aun no se resolvio
 * @param respuestaVencida true si sigue abierto y ya paso el limite de respuesta
 * @param resolucionVencida true si sigue abierto y ya paso el limite de resolucion
 */
public record EstadoSla(
        Boolean respuestaCumplida,
        Boolean resolucionCumplida,
        boolean respuestaVencida,
        boolean resolucionVencida) {
}
