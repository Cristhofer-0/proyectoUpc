package com.proyectoupc.siget.domain.repository;

import java.util.List;
import java.util.Optional;

import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.domain.entity.Transicion;

/**
 * Puertos de salida del modulo de catalogos.
 */
public final class CatalogosPorts {

    private CatalogosPorts() {
    }

    public interface CategoriaRepository {
        Optional<Categoria> buscarPorId(Long id);

        Optional<Categoria> buscarPorNombre(String nombre);

        Categoria guardar(Categoria categoria);

        List<Categoria> listar(boolean soloActivos);
    }

    public interface PrioridadRepository {
        Optional<Prioridad> buscarPorId(Long id);

        Optional<Prioridad> buscarPorNombre(String nombre);

        Prioridad guardar(Prioridad prioridad);

        List<Prioridad> listar(boolean soloActivos);
    }

    public interface EstadoRepository {
        Optional<Estado> buscarPorId(Long id);

        Optional<Estado> buscarPorCodigo(String codigo);

        Optional<Estado> buscarInicial();

        Estado guardar(Estado estado);

        List<Estado> listar(boolean soloActivos);
    }

    /** Matriz de transiciones (tablas {@code transiciones} y {@code transicion_rol}). */
    public interface TransicionRepository {
        List<Transicion> listar();
    }
}
