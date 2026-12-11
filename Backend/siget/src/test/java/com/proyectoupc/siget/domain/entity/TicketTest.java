package com.proyectoupc.siget.domain.entity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.enums.TipoBitacora;
import com.proyectoupc.siget.domain.exception.TransicionNoPermitidaException;
import com.proyectoupc.siget.domain.service.CalculadoraSla;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;

/**
 * Pruebas del agregado Ticket: la matriz de transiciones y los efectos sobre
 * Pruebas del agregado Ticket: la matriz de transiciones y los efectos sobre
 * las fechas (CP-001, CP-005).
 */
class TicketTest {

    private static final Instant AHORA = Instant.parse("2026-12-11T14:00:00Z");

    private Estado estado(String codigo, boolean esFinal, boolean pausaSla) {
        return new Estado(1L, codigo, codigo, null, "#000000", 1, false, esFinal, pausaSla, true, true);
    }

    private Ticket ticket(Estado inicial) {
        return Ticket.registrar(CodigoTicket.generar(2026, 1), "No puedo entrar a la VPN",
                "La VPN corporativa rechaza mis credenciales desde ayer", 3L, 2L, inicial, 15L,
                AHORA.plusSeconds(3600), AHORA.plusSeconds(86400), AHORA);
    }

    private Transicion transicion(Estado origen, Estado destino) {
        return new Transicion(1L, origen, destino, Set.of(CodigoRol.TECNICO));
    }

    @Test
    void noPermiteSaltarDeNuevoAResuelto() {
        Estado nuevo = estado(CodigoEstado.NUEVO.codigo(), false, false);
        Estado resuelto = estado(CodigoEstado.RESUELTO.codigo(), false, false);
        Ticket ticket = ticket(nuevo);

        assertThatThrownBy(() -> ticket.cambiarEstado(resuelto, List.of(), "salto", AHORA))
                .isInstanceOf(TransicionNoPermitidaException.class);
    }

    @Test
    void cambiaDeEstadoYRegistraLaPrimeraRespuesta() {
        Estado nuevo = estado(CodigoEstado.NUEVO.codigo(), false, false);
        Estado analisis = estado(CodigoEstado.EN_ANALISIS.codigo(), false, false);
        Ticket ticket = ticket(nuevo);
        ticket.asignarA(9L, AHORA);

        ticket.cambiarEstado(analisis, List.of(transicion(nuevo, analisis)), null, AHORA.plusSeconds(60));

        assertThat(ticket.getEstado().getCodigo()).isEqualTo(CodigoEstado.EN_ANALISIS.codigo());
        assertThat(ticket.getFechaPrimeraRespuesta()).isEqualTo(AHORA.plusSeconds(60));
    }

    @Test
    void noAvanzaSinTecnicoAsignado() {
        Estado nuevo = estado(CodigoEstado.NUEVO.codigo(), false, false);
        Estado analisis = estado(CodigoEstado.EN_ANALISIS.codigo(), false, false);
        Ticket ticket = ticket(nuevo);

        assertThatThrownBy(() -> ticket.cambiarEstado(analisis, List.of(transicion(nuevo, analisis)),
                null, AHORA)).isInstanceOf(TransicionNoPermitidaException.class);
    }

    @Test
    void exigeComentarioAlResolver() {
        Estado analisis = estado(CodigoEstado.EN_ANALISIS.codigo(), false, false);
        Estado resuelto = estado(CodigoEstado.RESUELTO.codigo(), false, false);
        Ticket ticket = ticket(analisis);
        ticket.asignarA(9L, AHORA);

        assertThatThrownBy(() -> ticket.cambiarEstado(resuelto,
                List.of(transicion(analisis, resuelto)), "  ", AHORA))
                .isInstanceOf(com.proyectoupc.siget.domain.exception.BusinessRuleException.class);
    }

    @Test
    void calculaElSlaVencido() {
        Estado nuevo = estado(CodigoEstado.NUEVO.codigo(), false, false);
        Ticket ticket = ticket(nuevo);

        var sla = CalculadoraSla.calcular(ticket, AHORA.plusSeconds(7200));

        // Pasada la hora de respuesta, pero dentro del limite de resolucion (24 h).
        assertThat(sla.respuestaVencida()).isTrue();
        assertThat(sla.respuestaCumplida()).isNull();
        assertThat(sla.resolucionVencida()).isFalse();

        // Pasados los dos limites.
        var vencido = CalculadoraSla.calcular(ticket, AHORA.plusSeconds(90000));
        assertThat(vencido.resolucionVencida()).isTrue();
    }

    @Test
    void laBitacoraEsDeTiposConocidos() {
        assertThat(TipoBitacora.values()).contains(TipoBitacora.REGISTRO, TipoBitacora.CAMBIO_ESTADO,
                TipoBitacora.REAPERTURA);
    }
}
