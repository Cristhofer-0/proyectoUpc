package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.repository.TicketsPorts;
import com.proyectoupc.siget.infrastructure.persistence.mapper.CatalogoMapper;
import com.proyectoupc.siget.infrastructure.persistence.repository.CategoriaJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.EstadoJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.PrioridadJpaRepository;

/**
 * Consulta de catalogos para el modulo de tickets.
 *
 * Es un puerto propio del modulo: tickets no depende del repositorio de
 * catalogos (PLAN.md 3.3).
 */
@Component
public class ConsultaCatalogosAdapter implements TicketsPorts.ConsultaCatalogos {

    private final CategoriaJpaRepository categorias;
    private final PrioridadJpaRepository prioridades;
    private final EstadoJpaRepository estados;

    public ConsultaCatalogosAdapter(CategoriaJpaRepository categorias,
                                    PrioridadJpaRepository prioridades,
                                    EstadoJpaRepository estados) {
        this.categorias = categorias;
        this.prioridades = prioridades;
        this.estados = estados;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<com.proyectoupc.siget.domain.entity.Categoria> categoria(Long id) {
        return categorias.findById(id).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<com.proyectoupc.siget.domain.entity.Prioridad> prioridad(Long id) {
        return prioridades.findById(id).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Estado> estado(Long id) {
        return estados.findById(id).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Estado> estadoPorCodigo(String codigo) {
        return estados.findByCodigo(codigo).map(CatalogoMapper::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Estado> estadoInicial() {
        return estados.findByEsInicialTrue().map(CatalogoMapper::aDominio);
    }
}
