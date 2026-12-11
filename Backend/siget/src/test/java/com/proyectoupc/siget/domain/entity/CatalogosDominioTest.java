package com.proyectoupc.siget.domain.entity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.enums.TipoBitacora;

class CatalogosDominioTest {

    @Test
    void gestionaCicloDeVidaDeCategoria() {
        Categoria categoria = Categoria.nueva("Redes", "Problemas de red y VPN");

        assertThat(categoria.getId()).isNull();
        assertThat(categoria.getNombre()).isEqualTo("Redes");
        assertThat(categoria.getDescripcion()).isEqualTo("Problemas de red y VPN");
        assertThat(categoria.isActivo()).isTrue();

        categoria.renombrar("Conectividad", "Wi-Fi, cableado y VPN");
        categoria.desactivar();
        assertThat(categoria.getNombre()).isEqualTo("Conectividad");
        assertThat(categoria.getDescripcion()).isEqualTo("Wi-Fi, cableado y VPN");
        assertThat(categoria.isActivo()).isFalse();

        categoria.activar();
        assertThat(categoria.isActivo()).isTrue();
    }

    @Test
    void gestionaPresentacionYActivacionDeEstado() {
        Estado estado = new Estado(2L, "EN_ANALISIS", "En analisis", "Revision inicial",
            "#2563EB", 2, false, false, false, true, true);

        assertThat(estado.getId()).isEqualTo(2L);
        assertThat(estado.getCodigo()).isEqualTo("EN_ANALISIS");
        assertThat(estado.getColor()).isEqualTo("#2563EB");
        assertThat(estado.getOrden()).isEqualTo(2);
        assertThat(estado.isEsInicial()).isFalse();
        assertThat(estado.isEsFinal()).isFalse();
        assertThat(estado.isPausaSla()).isFalse();
        assertThat(estado.isEsSistema()).isTrue();
        assertThat(estado.isActivo()).isTrue();

        estado.editarPresentacion("Analisis tecnico", "Diagnostico de causa", "#1D4ED8", 3);
        estado.desactivar();
        assertThat(estado.getNombre()).isEqualTo("Analisis tecnico");
        assertThat(estado.getDescripcion()).isEqualTo("Diagnostico de causa");
        assertThat(estado.getColor()).isEqualTo("#1D4ED8");
        assertThat(estado.getOrden()).isEqualTo(3);
        assertThat(estado.isActivo()).isFalse();

        estado.activar();
        assertThat(estado.isActivo()).isTrue();
    }

    @Test
    void validaTiemposYEdicionDePrioridad() {
        Prioridad prioridad = Prioridad.nueva("Alta", 2, 60, 240, "Atencion prioritaria");

        assertThat(prioridad.getId()).isNull();
        assertThat(prioridad.getNombre()).isEqualTo("Alta");
        assertThat(prioridad.getNivel()).isEqualTo(2);
        assertThat(prioridad.getTiempoRespuestaMin()).isEqualTo(60);
        assertThat(prioridad.getTiempoResolucionMin()).isEqualTo(240);
        assertThat(prioridad.getDescripcion()).isEqualTo("Atencion prioritaria");
        assertThat(prioridad.isActivo()).isTrue();

        prioridad.editar("Critica", 1, 30, 120, "Interrupcion total");
        prioridad.desactivar();
        assertThat(prioridad.getNombre()).isEqualTo("Critica");
        assertThat(prioridad.getNivel()).isEqualTo(1);
        assertThat(prioridad.getTiempoRespuestaMin()).isEqualTo(30);
        assertThat(prioridad.getTiempoResolucionMin()).isEqualTo(120);
        assertThat(prioridad.isActivo()).isFalse();

        prioridad.activar();
        assertThat(prioridad.isActivo()).isTrue();

        assertThatThrownBy(() -> Prioridad.nueva("Invalida", 1, 0, 60, "Desc"))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Prioridad.nueva("Invalida", 1, 120, 60, "Desc"))
            .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void verificaPermisosDeRolYTransicion() {
        Rol tecnico = new Rol(2L, CodigoRol.TECNICO, "Tecnico", "Atiende tickets",
            Set.of(CodigoPermiso.TICKET_CAMBIAR_ESTADO, CodigoPermiso.BITACORA_ESCRIBIR));

        assertThat(tecnico.getId()).isEqualTo(2L);
        assertThat(tecnico.getCodigo()).isEqualTo(CodigoRol.TECNICO);
        assertThat(tecnico.getNombre()).isEqualTo("Tecnico");
        assertThat(tecnico.getDescripcion()).isEqualTo("Atiende tickets");
        assertThat(tecnico.getPermisos()).hasSize(2);
        assertThat(tecnico.tienePermiso(CodigoPermiso.TICKET_CAMBIAR_ESTADO)).isTrue();
        assertThat(tecnico.tienePermiso(CodigoPermiso.USUARIO_ADMIN)).isFalse();

        Estado origen = new Estado(1L, "NUEVO", "Nuevo", null, "#000000", 1, true, false, false, true, true);
        Estado destino = new Estado(2L, "EN_ANALISIS", "En analisis", null, "#000000", 2, false, false, false, true, true);
        Transicion transicion = new Transicion(10L, origen, destino, Set.of(CodigoRol.TECNICO));

        assertThat(transicion.getId()).isEqualTo(10L);
        assertThat(transicion.getOrigen()).isSameAs(origen);
        assertThat(transicion.getDestino()).isSameAs(destino);
        assertThat(transicion.getRolesPermitidos()).containsExactly(CodigoRol.TECNICO);
        assertThat(transicion.permite(CodigoRol.TECNICO)).isTrue();
        assertThat(transicion.permite(CodigoRol.SOLICITANTE)).isFalse();
    }

    @Test
    void creaEntradaDeBitacoraConDatosDelServidor() {
        Instant ahora = Instant.parse("2026-12-11T15:00:00Z");
        EntradaBitacora entrada = EntradaBitacora.crear(
            5L, TipoBitacora.AVANCE, 9L, "Carlos Rojas", ahora, "Se reinicio el servicio.");

        assertThat(entrada.id()).isNull();
        assertThat(entrada.ticketId()).isEqualTo(5L);
        assertThat(entrada.tipo()).isEqualTo(TipoBitacora.AVANCE);
        assertThat(entrada.autorId()).isEqualTo(9L);
        assertThat(entrada.autorNombre()).isEqualTo("Carlos Rojas");
        assertThat(entrada.creadoEn()).isEqualTo(ahora);
        assertThat(entrada.comentario()).isEqualTo("Se reinicio el servicio.");
        assertThat(entrada.estadoAnteriorId()).isNull();
        assertThat(entrada.estadoNuevoId()).isNull();
        assertThat(entrada.tecnicoAnteriorId()).isNull();
        assertThat(entrada.tecnicoNuevoId()).isNull();
    }
}
