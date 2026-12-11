package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.domain.repository.CatalogosPorts;
import com.proyectoupc.siget.infrastructure.persistence.mapper.CatalogoMapper;
import com.proyectoupc.siget.infrastructure.persistence.repository.CategoriaJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.EstadoJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.PrioridadJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.TransicionJpaRepository;

/**
 * Adaptador del puerto de catalogos sobre Spring Data.
 */
@Component
public class PrioridadAdapter implements CatalogosPorts.PrioridadRepository {

    private final PrioridadJpaRepository prioridades;

    public PrioridadAdapter(PrioridadJpaRepository prioridades) {
        this.prioridades = prioridades;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Prioridad> buscarPorId(Long id) {
        return prioridades.findById(id).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Prioridad> buscarPorNombre(String nombre) {
        return prioridades.findByNombreIgnoreCase(nombre).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional
    public Prioridad guardar(Prioridad prioridad) {
        if (prioridad.getId() == null) {
            var entidad = new com.proyectoupc.siget.infrastructure.persistence.entity.PrioridadJpaEntity();
            CatalogoMapper.aplicar(prioridad, entidad);
            return CatalogoMapper.aDominio(prioridades.save(entidad));
        }
        var entidad = prioridades.findById(prioridad.getId())
                .orElseThrow(() -> new IllegalStateException("La prioridad no existe."));
        CatalogoMapper.aplicar(prioridad, entidad);
        return CatalogoMapper.aDominio(prioridades.save(entidad));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Prioridad> listar(boolean soloActivos) {
        List<com.proyectoupc.siget.infrastructure.persistence.entity.PrioridadJpaEntity> entidades =
                soloActivos ? prioridades.findByActivoTrue() : prioridades.findAll();
        return entidades.stream().map(CatalogoMapper::aDominio).toList();
    }
}
