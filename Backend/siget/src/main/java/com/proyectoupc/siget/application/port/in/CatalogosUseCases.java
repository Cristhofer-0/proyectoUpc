package com.proyectoupc.siget.application.port.in;

import com.proyectoupc.siget.application.dto.CatalogosCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto;

import java.util.List;

import com.proyectoupc.siget.application.dto.CatalogosCommand.CategoriaCommand;
import com.proyectoupc.siget.application.dto.CatalogosCommand.EstadoCommand;
import com.proyectoupc.siget.application.dto.CatalogosCommand.PrioridadCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.CategoriaDTO;
import com.proyectoupc.siget.application.dto.CatalogosDto.EstadoDTO;
import com.proyectoupc.siget.application.dto.CatalogosDto.PrioridadDTO;
import com.proyectoupc.siget.application.dto.ActorAutenticado;

/**
 * Puertos de entrada del modulo de catalogos (HU-008).
 *
 * Lectura: cualquier usuario autenticado (RN-CAT-01). Escritura: solo el
 * administrador.
 */
public final class CatalogosUseCases {

    private CatalogosUseCases() {
    }

    public interface CategoriaUseCase {
        List<CategoriaDTO> listar(ActorAutenticado actor, boolean soloActivos);

        CategoriaDTO obtener(ActorAutenticado actor, Long id);

        CategoriaDTO crear(ActorAutenticado actor, CategoriaCommand comando);

        CategoriaDTO actualizar(ActorAutenticado actor, Long id, CategoriaCommand comando);

        void desactivar(ActorAutenticado actor, Long id);
    }

    public interface PrioridadUseCase {
        List<PrioridadDTO> listar(ActorAutenticado actor, boolean soloActivos);

        PrioridadDTO obtener(ActorAutenticado actor, Long id);

        PrioridadDTO crear(ActorAutenticado actor, PrioridadCommand comando);

        PrioridadDTO actualizar(ActorAutenticado actor, Long id, PrioridadCommand comando);

        void desactivar(ActorAutenticado actor, Long id);
    }

    public interface EstadoUseCase {
        List<EstadoDTO> listar(ActorAutenticado actor, boolean soloActivos);

        EstadoDTO obtener(ActorAutenticado actor, Long id);

        EstadoDTO crear(ActorAutenticado actor, EstadoCommand comando);

        EstadoDTO actualizar(ActorAutenticado actor, Long id, EstadoCommand comando);

        void desactivar(ActorAutenticado actor, Long id);
    }
}
