package com.proyectoupc.siget.infrastructure.persistence.mapper;

import com.proyectoupc.siget.domain.entity.Rol;
import com.proyectoupc.siget.domain.entity.Usuario;
import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.valueobject.Email;
import com.proyectoupc.siget.infrastructure.persistence.entity.RolJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.entity.UsuarioJpaEntity;

/**
 * Mapeo entre la entidad JPA de usuarios y el agregado del dominio.
 */
public final class UsuarioMapper {

    private UsuarioMapper() {
    }

    public static Rol aDominio(RolJpaEntity entidad) {
        return new Rol(entidad.getId(), entidad.codigoDominio(), entidad.getNombre(),
                entidad.getDescripcion(), entidad.permisosDominio());
    }

    public static Usuario aDominio(UsuarioJpaEntity entidad) {
        return new Usuario(entidad.getId(), entidad.getNombres(), entidad.getApellidos(),
                Email.de(entidad.getEmail()), entidad.getPasswordHash(),
                aDominio(entidad.getRol()), entidad.isActivo(), entidad.getCreadoEn(),
                entidad.getUltimoLogin());
    }

    /** Copia los datos del agregado sobre la entidad persistida. */
    public static void aplicar(Usuario usuario, UsuarioJpaEntity entidad) {
        if (entidad.getId() == null) {
            entidad.setCreadoEn(usuario.getCreadoEn());
        }
        entidad.setNombres(usuario.getNombres());
        entidad.setApellidos(usuario.getApellidos());
        entidad.setEmail(usuario.getEmail().valor());
        entidad.setPasswordHash(usuario.getPasswordHash());
        entidad.setActivo(usuario.isActivo());
        entidad.setActualizadoEn(usuario.getActualizadoEn() == null
                ? usuario.getCreadoEn() : usuario.getActualizadoEn());
        entidad.setUltimoLogin(usuario.getUltimoLogin());
    }

    public static CodigoRol codigoRol(Usuario usuario) {
        return usuario.getRol().getCodigo();
    }

    public static CodigoPermiso primerPermiso(Usuario usuario) {
        return usuario.getRol().getPermisos().stream().findFirst().orElse(null);
    }
}
