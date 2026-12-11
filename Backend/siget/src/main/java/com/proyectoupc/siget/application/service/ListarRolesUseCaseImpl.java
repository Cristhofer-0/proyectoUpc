package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.UsuariosDto;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases;
import com.proyectoupc.siget.domain.repository.UsuariosPorts;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.application.dto.UsuariosDto.RolDTO;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases.ListarRolesUseCase;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.RolRepository;

/**
 * Catalogo de roles del sistema.
 */
@Service
public class ListarRolesUseCaseImpl implements ListarRolesUseCase {

    private final RolRepository rolRepository;

    public ListarRolesUseCaseImpl(RolRepository rolRepository) {
        this.rolRepository = rolRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<RolDTO> ejecutar(ActorAutenticado actor) {
        if (!actor.esAdministrador()) {
            throw new AccesoDenegadoException(
                    "Solo el administrador puede consultar el catalogo de roles.");
        }
        return rolRepository.listar().stream()
                .map(rol -> new RolDTO(rol.getId(), rol.getCodigo(), rol.getNombre(),
                        rol.getDescripcion(), rol.getPermisos()))
                .toList();
    }
}
