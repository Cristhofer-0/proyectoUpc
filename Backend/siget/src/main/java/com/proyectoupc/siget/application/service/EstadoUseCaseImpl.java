package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.CatalogosCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases;
import com.proyectoupc.siget.domain.repository.CatalogosPorts;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.CatalogosCommand.EstadoCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.EstadoDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.EstadoUseCase;
import com.proyectoupc.siget.domain.repository.CatalogosPorts.EstadoRepository;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.NotFoundException;

/**
 * HU-008: CRUD de estados.
 *
 * RN-CAT-05: los estados de sistema no se eliminan ni cambian de codigo; solo
 * se editan sus atributos de presentacion.
 */
@Service
public class EstadoUseCaseImpl implements EstadoUseCase {

    private final EstadoRepository estadoRepository;

    public EstadoUseCaseImpl(EstadoRepository estadoRepository) {
        this.estadoRepository = estadoRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<EstadoDTO> listar(ActorAutenticado actor, boolean soloActivos) {
        return estadoRepository.listar(soloActivos).stream().map(this::dto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public EstadoDTO obtener(ActorAutenticado actor, Long id) {
        return dto(estadoRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("El estado no existe.")));
    }

    @Override
    @Transactional
    public EstadoDTO crear(ActorAutenticado actor, EstadoCommand comando) {
        exigirAdministrador(actor);
        if (comando.nombre() == null || comando.nombre().isBlank()) {
            throw new IllegalArgumentException("El nombre es obligatorio.");
        }
        // Los estados nuevos requieren un codigo propio; se genera a partir del nombre.
        String codigo = "PERSONALIZADO_" + System.currentTimeMillis();
        Estado estado = new Estado(null, codigo, comando.nombre(), comando.descripcion(),
                comando.color(), comando.orden() == null ? 0 : comando.orden(),
                false, false, false, false, true);
        return dto(estadoRepository.guardar(estado));
    }

    @Override
    @Transactional
    public EstadoDTO actualizar(ActorAutenticado actor, Long id, EstadoCommand comando) {
        exigirAdministrador(actor);
        Estado estado = estadoRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("El estado no existe."));
        // RN-CAT-05: solo atributos de presentacion.
        estado.editarPresentacion(
                comando.nombre() == null || comando.nombre().isBlank() ? estado.getNombre()
                        : comando.nombre(),
                comando.descripcion() == null ? estado.getDescripcion() : comando.descripcion(),
                comando.color() == null ? estado.getColor() : comando.color(),
                comando.orden() == null ? estado.getOrden() : comando.orden());
        if (comando.activo() != null) {
            if (comando.activo()) {
                estado.activar();
            } else {
                estado.desactivar();
            }
        }
        return dto(estadoRepository.guardar(estado));
    }

    @Override
    @Transactional
    public void desactivar(ActorAutenticado actor, Long id) {
        exigirAdministrador(actor);
        Estado estado = estadoRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("El estado no existe."));
        if (estado.isEsSistema()) {
            throw new AccesoDenegadoException("Los estados de sistema no se pueden desactivar.");
        }
        estado.desactivar();
        estadoRepository.guardar(estado);
    }

    private void exigirAdministrador(ActorAutenticado actor) {
        if (!actor.esAdministrador()) {
            throw new AccesoDenegadoException(
                    "Solo el administrador puede administrar los catalogos.");
        }
    }

    private EstadoDTO dto(Estado estado) {
        return new EstadoDTO(estado.getId(), estado.getCodigo(), estado.getNombre(),
                estado.getDescripcion(), estado.getColor(), estado.getOrden(), estado.isEsInicial(),
                estado.isEsFinal(), estado.isPausaSla(), estado.isEsSistema(), estado.isActivo());
    }
}
