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
public class EstadoAdapter implements CatalogosPorts.EstadoRepository {

    private final EstadoJpaRepository estados;

    public EstadoAdapter(EstadoJpaRepository estados) {
        this.estados = estados;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Estado> buscarPorId(Long id) {
        return estados.findById(id).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Estado> buscarPorCodigo(String codigo) {
        return estados.findByCodigo(codigo).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Estado> buscarInicial() {
        return estados.findByEsInicialTrue().map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional
    public Estado guardar(Estado estado) {
        if (estado.getId() == null) {
            var entidad = new com.proyectoupc.siget.infrastructure.persistence.entity.EstadoJpaEntity();
            CatalogoMapper.aplicar(estado, entidad);
            return CatalogoMapper.aDominio(estados.save(entidad));
        }
        var entidad = estados.findById(estado.getId())
                .orElseThrow(() -> new IllegalStateException("El estado no existe."));
        CatalogoMapper.aplicar(estado, entidad);
        return CatalogoMapper.aDominio(estados.save(entidad));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Estado> listar(boolean soloActivos) {
        List<com.proyectoupc.siget.infrastructure.persistence.entity.EstadoJpaEntity> entidades =
                soloActivos ? estados.findByActivoTrue() : estados.findAll();
        return entidades.stream().map(CatalogoMapper::aDominio).toList();
    }
}
