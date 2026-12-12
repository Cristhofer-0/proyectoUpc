package com.proyectoupc.siget.domain.entity;

import com.proyectoupc.siget.domain.enums.TipoBitacora;

import java.time.Instant;

/**
 * Entrada de la bitacora de un ticket.
 *
 * Inmutable por diseno: el historial se escribe, no se corrige (RN-BIT-03,
 * RN-BIT-04). Autor y fecha los fija siempre el servidor.
 */
public record EntradaBitacora(
        Long id,
        Long ticketId,
        TipoBitacora tipo,
        Long autorId,
        String autorNombre,
        Instant creadoEn,
        String comentario,
        Long estadoAnteriorId,
        Long estadoNuevoId,
        Long tecnicoAnteriorId,
        Long tecnicoNuevoId,
        String imagenObjectKey,
        String imagenNombre,
        String imagenContentType) {

    public EntradaBitacora(Long id, Long ticketId, TipoBitacora tipo, Long autorId,
                           String autorNombre, Instant creadoEn, String comentario,
                           Long estadoAnteriorId, Long estadoNuevoId,
                           Long tecnicoAnteriorId, Long tecnicoNuevoId) {
        this(id, ticketId, tipo, autorId, autorNombre, creadoEn, comentario,
                estadoAnteriorId, estadoNuevoId, tecnicoAnteriorId, tecnicoNuevoId,
                null, null, null);
    }

    public static EntradaBitacora crear(Long ticketId, TipoBitacora tipo, Long autorId,
                                        String autorNombre, Instant creadoEn, String comentario) {
        return new EntradaBitacora(null, ticketId, tipo, autorId, autorNombre, creadoEn,
                comentario, null, null, null, null, null, null, null);
    }

    public static EntradaBitacora crearConImagen(Long ticketId, TipoBitacora tipo, Long autorId,
                                                 String autorNombre, Instant creadoEn,
                                                 String comentario, String imagenObjectKey,
                                                 String imagenNombre, String imagenContentType) {
        return new EntradaBitacora(null, ticketId, tipo, autorId, autorNombre, creadoEn,
                comentario, null, null, null, null,
                imagenObjectKey, imagenNombre, imagenContentType);
    }
}
