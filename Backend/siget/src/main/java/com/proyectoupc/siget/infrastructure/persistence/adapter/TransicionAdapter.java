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
import com.proyectoupc.siget.domain.repository.TicketsPorts;
import com.proyectoupc.siget.infrastructure.persistence.mapper.CatalogoMapper;
import com.proyectoupc.siget.infrastructure.persistence.repository.CategoriaJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.EstadoJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.PrioridadJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.TransicionJpaRepository;

/**
 * Adaptador del puerto de catalogos sobre Spring Data.
 */
@Component
public class TransicionAdapter implements CatalogosPorts.TransicionRepository,
        TicketsPorts.ConsultaTransiciones {

    private final TransicionJpaRepository transiciones;

    public TransicionAdapter(TransicionJpaRepository transiciones) {
        this.transiciones = transiciones;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Transicion> todas() {
        return listar();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Transicion> listar() {
        return transiciones.findAll().stream().map(CatalogoMapper::aDominio).toList();
    }
}
