package com.proyectoupc.siget.domain.service;

import java.time.Instant;

import com.proyectoupc.siget.domain.valueobject.EstadoSla;
import com.proyectoupc.siget.domain.entity.Ticket;

/**
 * Calculo del SLA de un ticket (PLAN.md 4.3).
 *
 * Son funciones puras: reciben el ticket y el instante actual, de modo que las
 * pruebas son deterministas (TD-03).
 */
public final class CalculadoraSla {

    private CalculadoraSla() {
    }

    public static EstadoSla calcular(Ticket ticket, Instant ahora) {
        Instant limiteResolucionEfectivo = ticket.limiteResolucionEfectivo(ahora);

        Boolean respuestaCumplida = null;
        boolean respuestaVencida = false;
        if (ticket.getFechaPrimeraRespuesta() != null) {
            respuestaCumplida = !ticket.getFechaPrimeraRespuesta().isAfter(ticket.getLimiteRespuesta());
        } else {
            respuestaVencida = ahora.isAfter(ticket.getLimiteRespuesta());
        }

        Boolean resolucionCumplida = null;
        boolean resolucionVencida = false;
        if (ticket.getFechaResolucion() != null) {
            resolucionCumplida = !ticket.getFechaResolucion().isAfter(limiteResolucionEfectivo);
        } else {
            resolucionVencida = ahora.isAfter(limiteResolucionEfectivo);
        }

        return new EstadoSla(respuestaCumplida, resolucionCumplida, respuestaVencida, resolucionVencida);
    }
}
