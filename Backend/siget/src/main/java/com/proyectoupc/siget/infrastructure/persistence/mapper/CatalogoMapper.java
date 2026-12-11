package com.proyectoupc.siget.infrastructure.persistence.mapper;

import java.util.HashSet;
import java.util.Set;

import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.infrastructure.persistence.entity.CategoriaJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.entity.EstadoJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.entity.PrioridadJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.entity.TransicionJpaEntity;

/**
 * Mapeo entre las entidades JPA de los catalogos y el dominio.
 */
public final class CatalogoMapper {

    private CatalogoMapper() {
    }

    public static Categoria aDominio(CategoriaJpaEntity entidad) {
        return new Categoria(entidad.getId(), entidad.getNombre(), entidad.getDescripcion(),
                entidad.isActivo());
    }

    public static void aplicar(Categoria dominio, CategoriaJpaEntity entidad) {
        entidad.setNombre(dominio.getNombre());
        entidad.setDescripcion(dominio.getDescripcion());
        entidad.setActivo(dominio.isActivo());
    }

    public static Prioridad aDominio(PrioridadJpaEntity entidad) {
        return new Prioridad(entidad.getId(), entidad.getNombre(), entidad.getNivel(),
                entidad.getTiempoRespuestaMin(), entidad.getTiempoResolucionMin(),
                entidad.getDescripcion(), entidad.isActivo());
    }

    public static void aplicar(Prioridad dominio, PrioridadJpaEntity entidad) {
        entidad.setNombre(dominio.getNombre());
        entidad.setNivel(dominio.getNivel());
        entidad.setTiempoRespuestaMin(dominio.getTiempoRespuestaMin());
        entidad.setTiempoResolucionMin(dominio.getTiempoResolucionMin());
        entidad.setDescripcion(dominio.getDescripcion());
        entidad.setActivo(dominio.isActivo());
    }

    public static Estado aDominio(EstadoJpaEntity entidad) {
        return new Estado(entidad.getId(), entidad.getCodigo(), entidad.getNombre(),
                entidad.getDescripcion(), entidad.getColor(), entidad.getOrden(),
                entidad.isEsInicial(), entidad.isEsFinal(), entidad.isPausaSla(),
                entidad.isEsSistema(), entidad.isActivo());
    }

    public static void aplicar(Estado dominio, EstadoJpaEntity entidad) {
        entidad.setNombre(dominio.getNombre());
        entidad.setDescripcion(dominio.getDescripcion());
        entidad.setColor(dominio.getColor());
        entidad.setOrden(dominio.getOrden());
        entidad.setActivo(dominio.isActivo());
    }

    public static Transicion aDominio(TransicionJpaEntity entidad) {
        Set<CodigoRol> roles = new HashSet<>();
        entidad.getRoles().forEach(rol -> roles.add(CodigoRol.valueOf(rol.getCodigo())));
        return new Transicion(entidad.getId(), aDominio(entidad.getOrigen()),
                aDominio(entidad.getDestino()), roles);
    }
}
