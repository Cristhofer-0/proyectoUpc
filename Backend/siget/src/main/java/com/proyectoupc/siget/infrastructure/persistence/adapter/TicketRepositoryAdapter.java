package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.CriterioListadoTickets;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.repository.TicketsPorts;
import com.proyectoupc.siget.infrastructure.persistence.entity.TicketJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.mapper.TicketMapper;
import com.proyectoupc.siget.infrastructure.persistence.repository.CategoriaJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.EstadoJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.PrioridadJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.TicketJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.UsuarioJpaRepository;

/**
 * Adaptador del puerto {@code TicketRepository} sobre Spring Data.
 */
@Component
public class TicketRepositoryAdapter implements TicketsPorts.TicketRepository {

    private final TicketJpaRepository tickets;
    private final EstadoJpaRepository estados;
    private final CategoriaJpaRepository categorias;
    private final PrioridadJpaRepository prioridades;
    private final UsuarioJpaRepository usuarios;

    public TicketRepositoryAdapter(TicketJpaRepository tickets, EstadoJpaRepository estados,
                                   CategoriaJpaRepository categorias,
                                   PrioridadJpaRepository prioridades,
                                   UsuarioJpaRepository usuarios) {
        this.tickets = tickets;
        this.estados = estados;
        this.categorias = categorias;
        this.prioridades = prioridades;
        this.usuarios = usuarios;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Ticket> buscarPorId(Long id) {
        return tickets.findById(id).map(TicketMapper::aDominio);
    }

    @Override
    @Transactional
    public Ticket guardar(Ticket ticket) {
        if (ticket.getId() == null) {
            TicketJpaEntity entidad = new TicketJpaEntity();
            entidad.setCodigo(ticket.getCodigo().valor());
            entidad.setTitulo(ticket.getTitulo());
            entidad.setDescripcion(ticket.getDescripcion());
            entidad.setCreadoEn(ticket.getCreadoEn());
            entidad.setActualizadoEn(ticket.getActualizadoEn());
            entidad.setLimiteRespuesta(ticket.getLimiteRespuesta());
            entidad.setLimiteResolucion(ticket.getLimiteResolucion());
            entidad.setCategoria(categorias.findById(ticket.getCategoriaId())
                    .orElseThrow(() -> new IllegalStateException("La categoria no existe.")));
            entidad.setPrioridad(prioridades.findById(ticket.getPrioridadId())
                    .orElseThrow(() -> new IllegalStateException("La prioridad no existe.")));
            entidad.setEstado(entidadEstado(ticket));
            entidad.setSolicitante(usuarios.findById(ticket.getSolicitanteId())
                    .orElseThrow(() -> new IllegalStateException("El solicitante no existe.")));
            return TicketMapper.aDominio(tickets.save(entidad));
        }

        TicketJpaEntity entidad = tickets.findById(ticket.getId())
                .orElseThrow(() -> new IllegalStateException("El ticket no existe."));
        entidad.setEstado(entidadEstado(ticket));
        entidad.setTecnico(ticket.getTecnicoId() == null ? null
                : usuarios.findById(ticket.getTecnicoId())
                        .orElseThrow(() -> new IllegalStateException("El tecnico no existe.")));
        entidad.setActualizadoEn(ticket.getActualizadoEn());
        entidad.setFechaAsignacion(ticket.getFechaAsignacion());
        entidad.setFechaPrimeraRespuesta(ticket.getFechaPrimeraRespuesta());
        entidad.setFechaResolucion(ticket.getFechaResolucion());
        entidad.setFechaCierre(ticket.getFechaCierre());
        entidad.setPausaDesde(ticket.getPausaDesde());
        entidad.setTiempoPausadoSeg(ticket.getTiempoPausadoSeg());
        entidad.setCantidadReaperturas(ticket.getCantidadReaperturas());
        return TicketMapper.aDominio(tickets.save(entidad));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Ticket> listar(CriterioListadoTickets criterio, int offset, int limit) {
        var pagina = org.springframework.data.domain.PageRequest.of(offset / limit, limit,
                TicketSpecifications.orden(criterio.pagina()));
        return tickets.findAll(TicketSpecifications.filtro(criterio), pagina)
                .stream().map(TicketMapper::aDominio).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long contar(CriterioListadoTickets criterio) {
        return tickets.count(TicketSpecifications.filtro(criterio));
    }

    private com.proyectoupc.siget.infrastructure.persistence.entity.EstadoJpaEntity entidadEstado(Ticket ticket) {
        return estados.findById(ticket.getEstado().getId())
                .orElseThrow(() -> new IllegalStateException("El estado no existe."));
    }
}
