package com.proyectoupc.siget.application.dto;

import com.proyectoupc.siget.domain.enums.CodigoRol;

import java.time.Instant;
import java.util.List;

/**
 * DTOs de la capa de aplicacion del modulo de tickets.
 *
 * Son los unicos tipos que cruzan la frontera entre casos de uso y puertos de
 * salida: asi el modulo no depende del dominio de otros modulos.
 */
public final class TicketsDto {

    private TicketsDto() {
    }

    /** Proyeccion minima de un usuario (dueno o tecnico). */
    public record UsuarioResumenDTO(Long id, String nombre) {
    }

    /** Usuario con los datos que el modulo de tickets necesita validar. */
    public record UsuarioDTO(Long id, String nombre, String email,
                             com.proyectoupc.siget.domain.enums.CodigoRol rol, boolean activo) {
    }

    public record CategoriaDTO(Long id, String nombre) {
    }

    public record PrioridadDTO(Long id, String nombre, int nivel) {
    }

    public record EstadoDTO(String codigo, String nombre, String color) {
    }

    public record SlaDTO(Boolean respuestaCumplida, Boolean resolucionCumplida,
                          boolean respuestaVencida, boolean resolucionVencida) {
    }

    public record AccionesPermitidasDTO(boolean puedeAsignar, boolean puedeCambiarEstado,
                                        boolean puedeComentar, boolean puedeReabrir,
                                        List<String> transicionesPermitidas) {
    }

    public record ImagenBitacoraDTO(String url, String nombre) {
    }

    public record BitacoraDTO(Long id, String tipo, UsuarioResumenDTO autor, Instant creadoEn,
                              String comentario, EstadoDTO estadoAnterior, EstadoDTO estadoNuevo,
                              UsuarioResumenDTO tecnicoAnterior, UsuarioResumenDTO tecnicoNuevo,
                              ImagenBitacoraDTO imagen) {
    }

    /** Fila del listado de tickets (PLAN.md 7.2). */
    public record TicketResumenDTO(
            Long id,
            String codigo,
            String titulo,
            EstadoDTO estado,
            CategoriaDTO categoria,
            PrioridadDTO prioridad,
            UsuarioResumenDTO solicitante,
            UsuarioResumenDTO tecnico,
            Instant creadoEn,
            Instant actualizadoEn,
            Instant limiteRespuesta,
            Instant limiteResolucion,
            SlaDTO sla) {
    }

    /** Detalle del ticket con historial y acciones permitidas (RN-DET-02/03). */
    public record TicketDetalleDTO(
            TicketResumenDTO ticket,
            String descripcion,
            Instant fechaAsignacion,
            Instant fechaPrimeraRespuesta,
            Instant fechaResolucion,
            Instant fechaCierre,
            int cantidadReaperturas,
            AccionesPermitidasDTO accionesPermitidas,
            List<BitacoraDTO> bitacora,
            long version) {
    }
}
