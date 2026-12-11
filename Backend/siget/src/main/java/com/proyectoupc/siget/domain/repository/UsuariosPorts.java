package com.proyectoupc.siget.domain.repository;

import java.util.List;
import java.util.Optional;

import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.entity.Rol;
import com.proyectoupc.siget.domain.entity.Usuario;

/**
 * Puertos de salida del modulo de usuarios.
 */
public final class UsuariosPorts {

    private UsuariosPorts() {
    }

    public interface UsuarioRepository {
        Optional<Usuario> buscarPorId(Long id);

        Optional<Usuario> buscarPorEmail(String email);

        Usuario guardar(Usuario usuario);

        List<Usuario> listar(CodigoRol rol, Boolean activo, String texto, int offset, int limit);

        long contar(CodigoRol rol, Boolean activo, String texto);
    }

    public interface RolRepository {
        Optional<Rol> buscarPorId(Long id);

        Optional<Rol> buscarPorCodigo(CodigoRol codigo);

        List<Rol> listar();
    }

    /** Tickets abiertos asignados a un tecnico (RN-USU-07). */
    public interface ConsultaTicketsAbiertos {
        long contarAbiertosDe(Long usuarioId);
    }
}
