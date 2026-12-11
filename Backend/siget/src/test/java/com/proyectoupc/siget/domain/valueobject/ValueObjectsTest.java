package com.proyectoupc.siget.domain.valueobject;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.enums.CodigoError;
import com.proyectoupc.siget.domain.exception.BusinessRuleException;

class ValueObjectsTest {

    @Test
    void normalizaYValidaEmail() {
        Email correo = Email.de("  Admin@SIGET.Com  ");

        assertThat(correo.valor()).isEqualTo("admin@siget.com");
        assertThat(correo.toString()).isEqualTo("admin@siget.com");
        assertThat(correo.esIgual(Email.de("admin@siget.com"))).isTrue();
        assertThat(correo.esIgual(Email.de("otro@siget.com"))).isFalse();
        assertThat(correo.esIgual(null)).isFalse();

        BusinessRuleException duplicado = Email.duplicado("admin@siget.com");
        assertThat(duplicado.codigo()).isEqualTo(CodigoError.EMAIL_DUPLICADO);
        assertThat(duplicado.getMessage()).contains("admin@siget.com");

        assertThatThrownBy(() -> Email.de(null)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Email.de("   ")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Email.de("correo-invalido")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void generaYValidaCodigoTicket() {
        CodigoTicket porAnio = CodigoTicket.generar(2026, 7);
        assertThat(porAnio.valor()).isEqualTo("TCK-2026-000007");

        CodigoTicket porInstante = CodigoTicket.generar(Instant.parse("2026-06-15T10:00:00Z"), 123L);
        assertThat(porInstante.valor()).isEqualTo("TCK-2026-000123");
        assertThat(CodigoTicket.de("TCK-2026-000123")).isEqualTo(porInstante);

        assertThatThrownBy(() -> CodigoTicket.de(null)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> CodigoTicket.de("TICKET-2026-1")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void protegeListaDeAccionesPermitidasYRepresentaEstadoSla() {
        List<String> listaMutable = new ArrayList<>(List.of("EN_ANALISIS", "EN_ATENCION"));
        AccionesPermitidas acciones = new AccionesPermitidas(true, true, false, false, listaMutable);

        listaMutable.add("CERRADO");

        assertThat(acciones.puedeAsignar()).isTrue();
        assertThat(acciones.puedeCambiarEstado()).isTrue();
        assertThat(acciones.puedeComentar()).isFalse();
        assertThat(acciones.puedeReabrir()).isFalse();
        assertThat(acciones.transicionesPermitidas()).containsExactly("EN_ANALISIS", "EN_ATENCION");
        assertThatThrownBy(() -> acciones.transicionesPermitidas().add("RESUELTO"))
            .isInstanceOf(UnsupportedOperationException.class);

        EstadoSla sla = new EstadoSla(true, false, false, true);
        assertThat(sla.respuestaCumplida()).isTrue();
        assertThat(sla.resolucionCumplida()).isFalse();
        assertThat(sla.respuestaVencida()).isFalse();
        assertThat(sla.resolucionVencida()).isTrue();
    }
}
