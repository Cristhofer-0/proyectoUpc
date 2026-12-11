package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.UsuariosDto;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases;
import com.proyectoupc.siget.domain.repository.UsuariosPorts;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioResumenDTO;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases.ListarTecnicosUseCase;
import com.proyectoupc.siget.domain.repository.UsuariosPorts.UsuarioRepository;

/**
 * RN-USU-08: tecnicos activos para el combo de asignacion.
 */
@Service
public class ListarTecnicosUseCaseImpl implements ListarTecnicosUseCase {

    private final UsuarioRepository usuarioRepository;

    public ListarTecnicosUseCaseImpl(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<UsuarioResumenDTO> ejecutar(ActorAutenticado actor) {
        if (!actor.esCoordinadorOAdmin()) {
            throw new AccesoDenegadoException(
                    "No tienes permiso para consultar el directorio de usuarios.");
        }
        return usuarioRepository.listar(CodigoRol.TECNICO, true, null, 0, 100).stream()
                .map(usuario -> new UsuarioResumenDTO(usuario.getId(), usuario.getNombreCompleto(),
                        usuario.getEmail().valor(), usuario.getRol().getCodigo(), usuario.isActivo()))
                .toList();
    }
}
