package com.proyectoupc.siget.infrastructure.persistence.mapper;

import com.proyectoupc.siget.domain.entity.EntradaBitacora;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;
import com.proyectoupc.siget.infrastructure.persistence.entity.BitacoraJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.entity.TicketJpaEntity;

/**
 * Mapeo entre las entidades JPA de tickets y el dominio.
 */
public final class TicketMapper {

    private TicketMapper() {
    }

    public static Ticket aDominio(TicketJpaEntity entidad) {
        return new Ticket(
                entidad.getId(),
                CodigoTicket.de(entidad.getCodigo()),
                entidad.getTitulo(),
                entidad.getDescripcion(),
                entidad.getCategoria().getId(),
                entidad.getPrioridad().getId(),
                CatalogoMapper.aDominio(entidad.getEstado()),
                entidad.getSolicitante().getId(),
                entidad.getTecnico() == null ? null : entidad.getTecnico().getId(),
                entidad.getCreadoEn(),
                entidad.getActualizadoEn(),
                entidad.getFechaAsignacion(),
                entidad.getFechaPrimeraRespuesta(),
                entidad.getFechaResolucion(),
                entidad.getFechaCierre(),
                entidad.getLimiteRespuesta(),
                entidad.getLimiteResolucion(),
                entidad.getPausaDesde(),
                entidad.getTiempoPausadoSeg(),
                entidad.getCantidadReaperturas(),
                entidad.getVersion());
    }

    /** Copia del agregado sobre la entidad persistida (el id y el codigo no cambian). */
    public static void aplicar(Ticket dominio, TicketJpaEntity entidad) {
        entidad.setEstado(entidad.getEstado());
        entidad.setTecnico(entidad.getTecnico());
        entidad.setActualizadoEn(dominio.getActualizadoEn());
        entidad.setFechaAsignacion(dominio.getFechaAsignacion());
        entidad.setFechaPrimeraRespuesta(dominio.getFechaPrimeraRespuesta());
        entidad.setFechaResolucion(dominio.getFechaResolucion());
        entidad.setFechaCierre(dominio.getFechaCierre());
        entidad.setPausaDesde(dominio.getPausaDesde());
        entidad.setTiempoPausadoSeg(dominio.getTiempoPausadoSeg());
        entidad.setCantidadReaperturas(dominio.getCantidadReaperturas());
    }

    public static EntradaBitacora aDominio(BitacoraJpaEntity entidad) {
        return new EntradaBitacora(
                entidad.getId(),
                entidad.getTicket().getId(),
                entidad.getTipo(),
                entidad.getAutor().getId(),
                entidad.getAutor().getNombres() + " " + entidad.getAutor().getApellidos(),
                entidad.getCreadoEn(),
                entidad.getComentario(),
                entidad.getEstadoAnteriorId(),
                entidad.getEstadoNuevoId(),
                entidad.getTecnicoAnteriorId(),
                entidad.getTecnicoNuevoId(),
                entidad.getImagenObjectKey(),
                entidad.getImagenNombre(),
                entidad.getImagenContentType());
    }
}
