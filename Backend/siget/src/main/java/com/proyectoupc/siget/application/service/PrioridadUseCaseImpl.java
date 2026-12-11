package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.CatalogosCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases;
import com.proyectoupc.siget.domain.repository.CatalogosPorts;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.CatalogosCommand.PrioridadCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.PrioridadDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.PrioridadUseCase;
import com.proyectoupc.siget.domain.repository.CatalogosPorts.PrioridadRepository;
import com.proyectoupc.siget.domain.exception.CatalogoDuplicadoException;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.NotFoundException;

/**
 * HU-008: CRUD de prioridades.
 *
 * RN-CAT-04: editar la prioridad no altera los tickets ya creados (el limite
 * de SLA se toma como snapshot al registrar el ticket).
 */
@Service
public class PrioridadUseCaseImpl implements PrioridadUseCase {

    private final PrioridadRepository prioridadRepository;

    public PrioridadUseCaseImpl(PrioridadRepository prioridadRepository) {
        this.prioridadRepository = prioridadRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PrioridadDTO> listar(ActorAutenticado actor, boolean soloActivos) {
        return prioridadRepository.listar(soloActivos).stream().map(this::dto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PrioridadDTO obtener(ActorAutenticado actor, Long id) {
        return dto(prioridadRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("La prioridad no existe.")));
    }

    @Override
    @Transactional
    public PrioridadDTO crear(ActorAutenticado actor, PrioridadCommand comando) {
        exigirAdministrador(actor);
        if (comando.nombre() == null || comando.nombre().isBlank()) {
            throw new IllegalArgumentException("El nombre es obligatorio.");
        }
        if (comando.tiempoRespuestaMin() == null || comando.tiempoResolucionMin() == null) {
            throw new IllegalArgumentException(
                    "Los tiempos de respuesta y resolucion son obligatorios.");
        }
        prioridadRepository.buscarPorNombre(comando.nombre()).ifPresent(existente -> {
            throw new CatalogoDuplicadoException("una prioridad", comando.nombre());
        });
        Prioridad prioridad = Prioridad.nueva(comando.nombre(), comando.nivel(),
                comando.tiempoRespuestaMin(), comando.tiempoResolucionMin(), comando.descripcion());
        if (Boolean.FALSE.equals(comando.activo())) {
            prioridad.desactivar();
        }
        return dto(prioridadRepository.guardar(prioridad));
    }

    @Override
    @Transactional
    public PrioridadDTO actualizar(ActorAutenticado actor, Long id, PrioridadCommand comando) {
        exigirAdministrador(actor);
        Prioridad prioridad = prioridadRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("La prioridad no existe."));
        String nombre = comando.nombre() == null || comando.nombre().isBlank()
                ? prioridad.getNombre() : comando.nombre();
        prioridadRepository.buscarPorNombre(nombre)
                .filter(otra -> !otra.getId().equals(id))
                .ifPresent(otra -> {
                    throw new CatalogoDuplicadoException("una prioridad", nombre);
                });
        prioridad.editar(nombre,
                comando.nivel() == 0 ? prioridad.getNivel() : comando.nivel(),
                comando.tiempoRespuestaMin() == null ? prioridad.getTiempoRespuestaMin()
                        : comando.tiempoRespuestaMin(),
                comando.tiempoResolucionMin() == null ? prioridad.getTiempoResolucionMin()
                        : comando.tiempoResolucionMin(),
                comando.descripcion() == null ? prioridad.getDescripcion() : comando.descripcion());
        if (comando.activo() != null) {
            if (comando.activo()) {
                prioridad.activar();
            } else {
                prioridad.desactivar();
            }
        }
        return dto(prioridadRepository.guardar(prioridad));
    }

    @Override
    @Transactional
    public void desactivar(ActorAutenticado actor, Long id) {
        exigirAdministrador(actor);
        Prioridad prioridad = prioridadRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("La prioridad no existe."));
        prioridad.desactivar();
        prioridadRepository.guardar(prioridad);
    }

    private void exigirAdministrador(ActorAutenticado actor) {
        if (!actor.esAdministrador()) {
            throw new AccesoDenegadoException(
                    "Solo el administrador puede administrar los catalogos.");
        }
    }

    private PrioridadDTO dto(Prioridad prioridad) {
        return new PrioridadDTO(prioridad.getId(), prioridad.getNombre(), prioridad.getNivel(),
                prioridad.getTiempoRespuestaMin(), prioridad.getTiempoResolucionMin(),
                prioridad.getDescripcion(), prioridad.isActivo());
    }
}
