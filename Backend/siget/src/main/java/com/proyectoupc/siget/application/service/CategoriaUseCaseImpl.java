package com.proyectoupc.siget.application.service;

import com.proyectoupc.siget.application.dto.CatalogosCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases;
import com.proyectoupc.siget.domain.repository.CatalogosPorts;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.CatalogosCommand.CategoriaCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.CategoriaDTO;
import com.proyectoupc.siget.application.port.in.CatalogosUseCases.CategoriaUseCase;
import com.proyectoupc.siget.domain.repository.CatalogosPorts.CategoriaRepository;
import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.exception.CatalogoDuplicadoException;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.NotFoundException;

/**
 * HU-008: CRUD de categorias.
 */
@Service
public class CategoriaUseCaseImpl implements CategoriaUseCase {

    private final CategoriaRepository categoriaRepository;

    public CategoriaUseCaseImpl(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoriaDTO> listar(ActorAutenticado actor, boolean soloActivos) {
        return categoriaRepository.listar(soloActivos).stream().map(this::dto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CategoriaDTO obtener(ActorAutenticado actor, Long id) {
        return dto(categoriaRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("La categoria no existe.")));
    }

    @Override
    @Transactional
    public CategoriaDTO crear(ActorAutenticado actor, CategoriaCommand comando) {
        exigirAdministrador(actor);
        // RN-CAT-02: nombre unico sin distinguir mayusculas.
        categoriaRepository.buscarPorNombre(comando.nombre()).ifPresent(existente -> {
            throw new CatalogoDuplicadoException("una categoria", comando.nombre());
        });
        Categoria categoria = Categoria.nueva(comando.nombre(), comando.descripcion());
        if (Boolean.FALSE.equals(comando.activo())) {
            categoria.desactivar();
        }
        return dto(categoriaRepository.guardar(categoria));
    }

    @Override
    @Transactional
    public CategoriaDTO actualizar(ActorAutenticado actor, Long id, CategoriaCommand comando) {
        exigirAdministrador(actor);
        Categoria categoria = categoriaRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("La categoria no existe."));
        if (comando.nombre() != null && !comando.nombre().isBlank()) {
            categoriaRepository.buscarPorNombre(comando.nombre())
                    .filter(otra -> !otra.getId().equals(id))
                    .ifPresent(otra -> {
                        throw new CatalogoDuplicadoException("una categoria", comando.nombre());
                    });
            categoria.renombrar(comando.nombre(),
                    comando.descripcion() == null ? categoria.getDescripcion() : comando.descripcion());
        } else if (comando.descripcion() != null) {
            categoria.renombrar(categoria.getNombre(), comando.descripcion());
        }
        if (comando.activo() != null) {
            if (comando.activo()) {
                categoria.activar();
            } else {
                categoria.desactivar();
            }
        }
        return dto(categoriaRepository.guardar(categoria));
    }

    @Override
    @Transactional
    public void desactivar(ActorAutenticado actor, Long id) {
        exigirAdministrador(actor);
        Categoria categoria = categoriaRepository.buscarPorId(id)
                .orElseThrow(() -> new NotFoundException("La categoria no existe."));
        // RN-CAT-03: baja logica e idempotente.
        categoria.desactivar();
        categoriaRepository.guardar(categoria);
    }

    private void exigirAdministrador(ActorAutenticado actor) {
        if (!actor.esAdministrador()) {
            throw new AccesoDenegadoException(
                    "Solo el administrador puede administrar los catalogos.");
        }
    }

    private CategoriaDTO dto(Categoria categoria) {
        return new CategoriaDTO(categoria.getId(), categoria.getNombre(), categoria.getDescripcion(),
                categoria.isActivo());
    }
}
