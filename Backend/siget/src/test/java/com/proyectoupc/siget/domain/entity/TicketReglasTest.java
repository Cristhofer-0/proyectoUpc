package com.proyectoupc.siget.domain.entity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.exception.AsignacionInvalidaException;
import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.exception.TransicionNoPermitidaException;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;

class TicketReglasTest {

    private static final Instant AHORA = Instant.parse("2026-12-11T14:00:00Z");

    private Estado estado(Long id, CodigoEstado codigo, boolean esInicial, boolean esFinal, boolean pausaSla) {
        return new Estado(id, codigo.codigo(), codigo.name(), null, "#000000",
            id.intValue(), esInicial, esFinal, pausaSla, true, true);
    }

    private Ticket registrarTicket(Estado inicial) {
        return Ticket.registrar(
            CodigoTicket.generar(2026, 42),
            "Error al generar reporte mensual",
            "Al exportar el reporte aparece pantalla en blanco.",
            2L, 3L, inicial, 100L,
            AHORA.plusSeconds(3600),
            AHORA.plusSeconds(7200),
            AHORA);
    }

    private Transicion transicion(Estado origen, Estado destino) {
        return new Transicion(1L, origen, destino, Set.of(CodigoRol.TECNICO, CodigoRol.COORDINADOR));
    }

    @Test
    void validaAsignacionYRechazaDuplicadosOEstadosFinales() {
        Estado nuevo = estado(1L, CodigoEstado.NUEVO, true, false, false);
        Estado cerrado = estado(6L, CodigoEstado.CERRADO, false, true, false);
        Ticket ticket = registrarTicket(nuevo);

        assertThat(ticket.getCodigo().valor()).isEqualTo("TCK-2026-000042");
        assertThat(ticket.getTitulo()).isEqualTo("Error al generar reporte mensual");
        assertThat(ticket.getDescripcion()).contains("pantalla en blanco");
        assertThat(ticket.getCategoriaId()).isEqualTo(2L);
        assertThat(ticket.getPrioridadId()).isEqualTo(3L);
        assertThat(ticket.getSolicitanteId()).isEqualTo(100L);
        assertThat(ticket.getCreadoEn()).isEqualTo(AHORA);
        assertThat(ticket.esPropioDe(100L)).isTrue();
        assertThat(ticket.esPropioDe(999L)).isFalse();
        assertThat(ticket.estaAsignadoA(null)).isFalse();
        assertThat(ticket.estaCerrado()).isFalse();

        ticket.setVersion(1L);
        assertThat(ticket.getVersion()).isEqualTo(1L);

        ticket.asignarA(50L, AHORA.plusSeconds(120));
        assertThat(ticket.getTecnicoId()).isEqualTo(50L);
        assertThat(ticket.getFechaAsignacion()).isEqualTo(AHORA.plusSeconds(120));
        assertThat(ticket.estaAsignadoA(50L)).isTrue();
        assertThat(ticket.estaAsignadoA(51L)).isFalse();

        assertThatThrownBy(() -> ticket.asignarA(50L, AHORA.plusSeconds(180)))
            .isInstanceOf(AsignacionInvalidaException.class);

        Ticket ticketCerrado = registrarTicket(cerrado);
        assertThat(ticketCerrado.estaCerrado()).isTrue();
        assertThatThrownBy(() -> ticketCerrado.asignarA(50L, AHORA.plusSeconds(200)))
            .isInstanceOf(AsignacionInvalidaException.class);
    }

    @Test
    void manejaPausaDeSlaCierreYReapertura() {
        Estado nuevo = estado(1L, CodigoEstado.NUEVO, true, false, false);
        Estado analisis = estado(2L, CodigoEstado.EN_ANALISIS, false, false, false);
        Estado espera = estado(4L, CodigoEstado.EN_ESPERA_TERCEROS, false, false, true);
        Estado resuelto = estado(5L, CodigoEstado.RESUELTO, false, false, false);
        Estado cerrado = estado(6L, CodigoEstado.CERRADO, false, true, false);
        Estado reabierto = estado(7L, CodigoEstado.REABIERTO, false, false, false);

        Ticket ticket = registrarTicket(nuevo);
        ticket.asignarA(50L, AHORA.plusSeconds(60));

        assertThatThrownBy(() -> ticket.cambiarEstado(reabierto,
            List.of(transicion(nuevo, reabierto)), "intento", AHORA.plusSeconds(120)))
            .isInstanceOf(TransicionNoPermitidaException.class);

        ticket.cambiarEstado(analisis, List.of(transicion(nuevo, analisis)), null, AHORA.plusSeconds(300));

        assertThatThrownBy(() -> ticket.cambiarEstado(espera,
            List.of(transicion(analisis, espera)), null, AHORA.plusSeconds(400)))
            .isInstanceOf(BusinessRuleException.class);

        ticket.cambiarEstado(espera, List.of(transicion(analisis, espera)),
            "Pendiente de respuesta del proveedor", AHORA.plusSeconds(600));
        assertThat(ticket.getPausaDesde()).isEqualTo(AHORA.plusSeconds(600));
        assertThat(ticket.limiteResolucionEfectivo(AHORA.plusSeconds(1200)))
            .isEqualTo(ticket.getLimiteResolucion().plusSeconds(600));

        ticket.cambiarEstado(analisis, List.of(transicion(espera, analisis)), null, AHORA.plusSeconds(1800));
        assertThat(ticket.getPausaDesde()).isNull();
        assertThat(ticket.getTiempoPausadoSeg()).isEqualTo(1200L);
        assertThat(ticket.limiteResolucionEfectivo(AHORA.plusSeconds(2000)))
            .isEqualTo(ticket.getLimiteResolucion().plusSeconds(1200));

        ticket.cambiarEstado(resuelto, List.of(transicion(analisis, resuelto)),
            "Parche aplicado", AHORA.plusSeconds(2400));
        assertThat(ticket.getFechaResolucion()).isEqualTo(AHORA.plusSeconds(2400));

        ticket.cambiarEstado(cerrado, List.of(transicion(resuelto, cerrado)), null, AHORA.plusSeconds(3000));
        assertThat(ticket.getFechaCierre()).isEqualTo(AHORA.plusSeconds(3000));
        assertThat(ticket.estaCerrado()).isTrue();

        ticket.reabrir(reabierto, AHORA.plusSeconds(3600));
        assertThat(ticket.getEstado()).isSameAs(reabierto);
        assertThat(ticket.getCantidadReaperturas()).isEqualTo(1);
        assertThat(ticket.getFechaResolucion()).isNull();
        assertThat(ticket.getFechaCierre()).isNull();
        assertThat(ticket.getTecnicoId()).isEqualTo(50L);
    }

    @Test
    void registraPrimeraRespuestaUnaSolaVezDesdeBitacora() {
        Estado nuevo = estado(1L, CodigoEstado.NUEVO, true, false, false);
        Ticket ticket = registrarTicket(nuevo);

        ticket.registrarPrimeraRespuesta(AHORA.plusSeconds(500));
        ticket.registrarPrimeraRespuesta(AHORA.plusSeconds(900));

        assertThat(ticket.getFechaPrimeraRespuesta()).isEqualTo(AHORA.plusSeconds(500));
        assertThat(ticket.getActualizadoEn()).isEqualTo(AHORA.plusSeconds(500));
    }
}
