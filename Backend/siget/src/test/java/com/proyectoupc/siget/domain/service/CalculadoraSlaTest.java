package com.proyectoupc.siget.domain.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;
import com.proyectoupc.siget.domain.valueobject.EstadoSla;

class CalculadoraSlaTest {

    private static final Instant AHORA = Instant.parse("2026-12-11T14:00:00Z");

    private Estado estado(Long id, CodigoEstado codigo, boolean esInicial, boolean esFinal, boolean pausaSla) {
        return new Estado(id, codigo.codigo(), codigo.name(), null, "#000000",
            id.intValue(), esInicial, esFinal, pausaSla, true, true);
    }

    private Ticket crearTicket(Estado inicial) {
        return Ticket.registrar(
            CodigoTicket.generar(2026, 10),
            "Falla en servicio de correo",
            "No se pueden enviar correos externos desde la sucursal.",
            1L, 1L, inicial, 20L,
            AHORA.plusSeconds(3600),   // 15:00 limite respuesta
            AHORA.plusSeconds(7200),   // 16:00 limite resolucion
            AHORA);
    }

    private Transicion transicion(Estado origen, Estado destino) {
        return new Transicion(1L, origen, destino, Set.of(CodigoRol.TECNICO, CodigoRol.COORDINADOR));
    }

    @Test
    void calculaSlaEnPlazoParaTicketRecienRegistrado() {
        Estado nuevo = estado(1L, CodigoEstado.NUEVO, true, false, false);
        Ticket ticket = crearTicket(nuevo);

        EstadoSla sla = CalculadoraSla.calcular(ticket, AHORA.plusSeconds(300));

        assertThat(sla.respuestaCumplida()).isNull();
        assertThat(sla.resolucionCumplida()).isNull();
        assertThat(sla.respuestaVencida()).isFalse();
        assertThat(sla.resolucionVencida()).isFalse();
    }

    @Test
    void cumpleSlaDeResolucionCuandoHuboPausaEnEsperaDeTerceros() {
        Estado nuevo = estado(1L, CodigoEstado.NUEVO, true, false, false);
        Estado analisis = estado(2L, CodigoEstado.EN_ANALISIS, false, false, false);
        Estado espera = estado(4L, CodigoEstado.EN_ESPERA_TERCEROS, false, false, true);
        Estado resuelto = estado(5L, CodigoEstado.RESUELTO, false, false, false);

        Ticket ticket = crearTicket(nuevo);
        ticket.asignarA(9L, AHORA.plusSeconds(300));

        // 14:20 -> pasa a EN_ANALISIS (cumple primera respuesta antes de 15:00)
        ticket.cambiarEstado(analisis, List.of(transicion(nuevo, analisis)), null, AHORA.plusSeconds(1200));

        // 14:30 -> entra a EN_ESPERA_TERCEROS (pausa reloj SLA)
        ticket.cambiarEstado(espera, List.of(transicion(analisis, espera)),
            "Esperando validacion del proveedor", AHORA.plusSeconds(1800));

        // 15:30 -> regresa a EN_ANALISIS (acumula 1 hora de pausa; limite efectivo pasa a 17:00)
        ticket.cambiarEstado(analisis, List.of(transicion(espera, analisis)), null, AHORA.plusSeconds(5400));

        // 16:30 -> pasa a RESUELTO (despues de 16:00 original, pero dentro de 17:00 con pausa)
        ticket.cambiarEstado(resuelto, List.of(transicion(analisis, resuelto)),
            "Servicio restablecido correctamente", AHORA.plusSeconds(9000));

        EstadoSla sla = CalculadoraSla.calcular(ticket, AHORA.plusSeconds(9100));

        assertThat(sla.respuestaCumplida()).isTrue();
        assertThat(sla.respuestaVencida()).isFalse();
        assertThat(sla.resolucionCumplida()).isTrue();
        assertThat(sla.resolucionVencida()).isFalse();
    }

    @Test
    void marcaSlaIncumplidoCuandoRespondeYResuelveFueraDePlazo() {
        Estado nuevo = estado(1L, CodigoEstado.NUEVO, true, false, false);
        Estado analisis = estado(2L, CodigoEstado.EN_ANALISIS, false, false, false);
        Estado resuelto = estado(5L, CodigoEstado.RESUELTO, false, false, false);

        Ticket ticket = crearTicket(nuevo);
        ticket.asignarA(9L, AHORA.plusSeconds(600));

        // Responde a las 15:30 (despues del limite 15:00)
        ticket.cambiarEstado(analisis, List.of(transicion(nuevo, analisis)), null, AHORA.plusSeconds(5400));
        // Resuelve a las 17:00 (despues del limite 16:00)
        ticket.cambiarEstado(resuelto, List.of(transicion(analisis, resuelto)),
            "Resuelto fuera de tiempo", AHORA.plusSeconds(10800));

        EstadoSla sla = CalculadoraSla.calcular(ticket, AHORA.plusSeconds(11000));

        assertThat(sla.respuestaCumplida()).isFalse();
        assertThat(sla.resolucionCumplida()).isFalse();
    }
}
