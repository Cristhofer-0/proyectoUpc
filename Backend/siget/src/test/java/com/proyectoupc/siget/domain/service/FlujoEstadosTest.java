package com.proyectoupc.siget.domain.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.enums.CodigoRol;

class FlujoEstadosTest {

    private Estado estado(Long id, CodigoEstado codigo) {
        return new Estado(id, codigo.codigo(), codigo.name(), null, "#000000",
            id.intValue(), false, false, false, true, true);
    }

    @Test
    void filtraTransicionesPorOrigenRolYExcluyeReabiertoEnCambioDeEstado() {
        Estado nuevo = estado(1L, CodigoEstado.NUEVO);
        Estado analisis = estado(2L, CodigoEstado.EN_ANALISIS);
        Estado resuelto = estado(5L, CodigoEstado.RESUELTO);
        Estado cerrado = estado(6L, CodigoEstado.CERRADO);
        Estado reabierto = estado(7L, CodigoEstado.REABIERTO);

        Transicion nuevoAAnalisis = new Transicion(1L, nuevo, analisis,
            Set.of(CodigoRol.TECNICO, CodigoRol.COORDINADOR));
        Transicion resueltoACerrado = new Transicion(2L, resuelto, cerrado,
            Set.of(CodigoRol.COORDINADOR, CodigoRol.ADMINISTRADOR));
        Transicion resueltoAReabierto = new Transicion(3L, resuelto, reabierto,
            Set.of(CodigoRol.SOLICITANTE, CodigoRol.ADMINISTRADOR));

        List<Transicion> todas = List.of(nuevoAAnalisis, resueltoACerrado, resueltoAReabierto);

        List<Transicion> permitidasAdmin = FlujoEstados.permitidas(resuelto, todas, CodigoRol.ADMINISTRADOR);
        assertThat(permitidasAdmin).hasSize(2);

        List<Transicion> paraPatchAdmin = FlujoEstados.permitidasParaCambioDeEstado(
            resuelto, todas, CodigoRol.ADMINISTRADOR);
        assertThat(paraPatchAdmin).containsExactly(resueltoACerrado);
        assertThat(FlujoEstados.codigosDestino(paraPatchAdmin)).containsExactly("CERRADO");

        assertThat(FlujoEstados.puedeTransicionar(nuevo, analisis, todas, CodigoRol.TECNICO)).isTrue();
        assertThat(FlujoEstados.puedeTransicionar(nuevo, analisis, todas, CodigoRol.SOLICITANTE)).isFalse();
        assertThat(FlujoEstados.puedeTransicionar(nuevo, cerrado, todas, CodigoRol.TECNICO)).isFalse();
    }
}
