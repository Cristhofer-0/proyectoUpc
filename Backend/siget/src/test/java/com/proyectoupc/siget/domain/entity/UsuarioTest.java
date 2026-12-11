package com.proyectoupc.siget.domain.entity;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.valueobject.Email;

class UsuarioTest {

    @Test
    void creaYActualizaDatosDeUsuario() {
        Instant ahora = Instant.parse("2026-12-11T14:00:00Z");
        Rol solicitante = new Rol(1L, CodigoRol.SOLICITANTE, "Solicitante", "Crea tickets",
            Set.of(CodigoPermiso.TICKET_CREAR, CodigoPermiso.TICKET_VER_PROPIOS));
        Rol tecnico = new Rol(2L, CodigoRol.TECNICO, "Tecnico", "Atiende tickets",
            Set.of(CodigoPermiso.TICKET_CAMBIAR_ESTADO));

        Usuario usuario = Usuario.nuevo("Ana", "Gomez", Email.de("ANA@SIGET.COM"),
            "$2a$10$hashInicial", solicitante, ahora);

        assertThat(usuario.getId()).isNull();
        assertThat(usuario.getNombres()).isEqualTo("Ana");
        assertThat(usuario.getApellidos()).isEqualTo("Gomez");
        assertThat(usuario.getNombreCompleto()).isEqualTo("Ana Gomez");
        assertThat(usuario.getEmail().valor()).isEqualTo("ana@siget.com");
        assertThat(usuario.getPasswordHash()).isEqualTo("$2a$10$hashInicial");
        assertThat(usuario.getRol()).isSameAs(solicitante);
        assertThat(usuario.isActivo()).isTrue();
        assertThat(usuario.getCreadoEn()).isEqualTo(ahora);
        assertThat(usuario.getActualizadoEn()).isEqualTo(ahora);
        assertThat(usuario.getUltimoLogin()).isNull();

        Instant masTarde = ahora.plusSeconds(300);
        usuario.desactivar();
        assertThat(usuario.isActivo()).isFalse();

        usuario.activar();
        usuario.cambiarRol(tecnico);
        usuario.cambiarEmail(Email.de("ana.gomez@siget.com"));
        usuario.cambiarPasswordHash("$2a$10$hashNuevo");
        usuario.registrarLogin(masTarde);
        usuario.marcarActualizado(masTarde.plusSeconds(60));

        assertThat(usuario.isActivo()).isTrue();
        assertThat(usuario.getRol()).isSameAs(tecnico);
        assertThat(usuario.getEmail().valor()).isEqualTo("ana.gomez@siget.com");
        assertThat(usuario.getPasswordHash()).isEqualTo("$2a$10$hashNuevo");
        assertThat(usuario.getUltimoLogin()).isEqualTo(masTarde);
        assertThat(usuario.getActualizadoEn()).isEqualTo(masTarde.plusSeconds(60));
    }
}
