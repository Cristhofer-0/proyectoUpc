package com.proyectoupc.siget.application.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.proyectoupc.siget.application.dto.PaginaSolicitud;

/**
 * Criterio de listado de tickets: filtros + alcance por rol.
 *
 * El alcance lo fija el caso de uso (RN-LIS-01), nunca el cliente.
 */
public record CriterioListadoTickets(
        String estado,
        Long prioridadId,
        Long categoriaId,
        Long tecnicoId,
        LocalDate desde,
        LocalDate hasta,
        String texto,
        Boolean sinAsignar,
        Boolean vencido,
        Long soloSolicitante,
        Long soloTecnico,
        Instant ahora,
        PaginaSolicitud pagina) {

    public static CriterioListadoTickets vacio(PaginaSolicitud pagina, Instant ahora) {
        return new CriterioListadoTickets(null, null, null, null, null, null, null, null, null,
                null, null, ahora, pagina);
    }

    /**
     * RN-LIS-01: el alcance por rol lo impone el caso de uso, no el cliente.
     * El administrador y el coordinador ven todos (ambos null).
     */
    public CriterioListadoTickets conAlcance(Long soloSolicitante, Long soloTecnico) {
        return new CriterioListadoTickets(estado, prioridadId, categoriaId, tecnicoId, desde,
                hasta, texto, sinAsignar, vencido, soloSolicitante, soloTecnico, ahora, pagina);
    }
}
