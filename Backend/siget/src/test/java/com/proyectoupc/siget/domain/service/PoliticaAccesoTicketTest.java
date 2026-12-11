package com.proyectoupc.siget.domain.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;

class PoliticaAccesoTicketTest {

    private static final Instant AHORA = Instant.parse("2026-12-11T14:00:00Z");

    private Ticket crearTicket(Long solicitanteId, Long tecnicoId) {
        Estado nuevo = new Estado(1L, CodigoEstado.NUEVO.codigo(), "Nuevo", null, "#000000",
            1, true, false, false, true, true);
        Ticket ticket = Ticket.registrar(CodigoTicket.generar(2026, 5), "Titulo prueba",
            "Descripcion prueba", 1L, 1L, nuevo, solicitanteId,
            AHORA.plusSeconds(3600), AHORA.plusSeconds(7200), AHORA);
        if (tecnicoId != null) {
            ticket.asignarA(tecnicoId, AHORA.plusSeconds(60));
        }
        return ticket;
    }

    @Test
    void evaluaPermisosDeLecturaOperacionAsignacionYReaperturaPorRol() {
        Ticket ticket = crearTicket(10L, 20L);

        assertThat(PoliticaAccesoTicket.puedeVer(CodigoRol.ADMINISTRADOR, 99L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeVer(CodigoRol.COORDINADOR, 99L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeVer(CodigoRol.SOLICITANTE, 10L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeVer(CodigoRol.SOLICITANTE, 11L, ticket)).isFalse();
        assertThat(PoliticaAccesoTicket.puedeVer(CodigoRol.TECNICO, 20L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeVer(CodigoRol.TECNICO, 10L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeVer(CodigoRol.TECNICO, 99L, ticket)).isFalse();

        assertThat(PoliticaAccesoTicket.puedeOperar(CodigoRol.ADMINISTRADOR, 99L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeOperar(CodigoRol.COORDINADOR, 99L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeOperar(CodigoRol.TECNICO, 20L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeOperar(CodigoRol.TECNICO, 99L, ticket)).isFalse();
        assertThat(PoliticaAccesoTicket.puedeOperar(CodigoRol.SOLICITANTE, 10L, ticket)).isFalse();

        assertThat(PoliticaAccesoTicket.puedeAsignar(CodigoRol.ADMINISTRADOR)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeAsignar(CodigoRol.COORDINADOR)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeAsignar(CodigoRol.TECNICO)).isFalse();
        assertThat(PoliticaAccesoTicket.puedeAsignar(CodigoRol.SOLICITANTE)).isFalse();

        assertThat(PoliticaAccesoTicket.puedeReabrir(CodigoRol.SOLICITANTE, 10L, ticket)).isTrue();
        assertThat(PoliticaAccesoTicket.puedeReabrir(CodigoRol.SOLICITANTE, 11L, ticket)).isFalse();
        assertThat(PoliticaAccesoTicket.puedeReabrir(CodigoRol.ADMINISTRADOR, 10L, ticket)).isFalse();
        assertThat(PoliticaAccesoTicket.puedeReabrir(CodigoRol.TECNICO, 20L, ticket)).isFalse();
    }
}
