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
public class CategoriaAdapter implements CatalogosPorts.CategoriaRepository {

    private final CategoriaJpaRepository categorias;

    public CategoriaAdapter(CategoriaJpaRepository categorias) {
        this.categorias = categorias;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Categoria> buscarPorId(Long id) {
        return categorias.findById(id).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Categoria> buscarPorNombre(String nombre) {
        return categorias.findByNombreIgnoreCase(nombre).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional
    public Categoria guardar(Categoria categoria) {
        if (categoria.getId() == null) {
            var entidad = new com.proyectoupc.siget.infrastructure.persistence.entity.CategoriaJpaEntity();
            CatalogoMapper.aplicar(categoria, entidad);
            return CatalogoMapper.aDominio(categorias.save(entidad));
        }
        var entidad = categorias.findById(categoria.getId())
                .orElseThrow(() -> new IllegalStateException("La categoria no existe."));
        CatalogoMapper.aplicar(categoria, entidad);
        return CatalogoMapper.aDominio(categorias.save(entidad));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Categoria> listar(boolean soloActivos) {
        List<com.proyectoupc.siget.infrastructure.persistence.entity.CategoriaJpaEntity> entidades =
                soloActivos ? categorias.findByActivoTrue() : categorias.findAll();
        return entidades.stream().map(CatalogoMapper::aDominio).toList();
    }
}
