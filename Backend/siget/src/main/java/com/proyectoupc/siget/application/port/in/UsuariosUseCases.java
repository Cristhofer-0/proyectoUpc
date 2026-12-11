package com.proyectoupc.siget.application.port.in;

import com.proyectoupc.siget.application.dto.UsuariosCommand;
import com.proyectoupc.siget.application.dto.UsuariosDto;

import java.util.List;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.PaginaResultado;
import com.proyectoupc.siget.application.dto.PaginaSolicitud;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.application.dto.UsuariosCommand.ActualizarUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosCommand.CrearUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosDto.RolDTO;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioDTO;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioResumenDTO;

/**
 * Puertos de entrada del modulo de usuarios (HU-011).
 */
public final class UsuariosUseCases {

    private UsuariosUseCases() {
    }

    /** CRUD de usuarios y roles. Solo el administrador (RN-USU-01). */
    public interface GestionarUsuariosUseCase {
        UsuarioDTO crear(ActorAutenticado actor, CrearUsuarioCommand comando);

        UsuarioDTO actualizar(ActorAutenticado actor, Long id, ActualizarUsuarioCommand comando);

        void desactivar(ActorAutenticado actor, Long id);

        UsuarioDTO obtener(ActorAutenticado actor, Long id);

        PaginaResultado<UsuarioDTO> listar(ActorAutenticado actor, CodigoRol rol, Boolean activo,
                                            String texto, PaginaSolicitud pagina);
    }

    /** RN-USU-08: tecnicos activos para el combo de asignacion. */
    public interface ListarTecnicosUseCase {
        List<UsuarioResumenDTO> ejecutar(ActorAutenticado actor);
    }

    /** Catalogo de roles. */
    public interface ListarRolesUseCase {
        List<RolDTO> ejecutar(ActorAutenticado actor);
    }
}
