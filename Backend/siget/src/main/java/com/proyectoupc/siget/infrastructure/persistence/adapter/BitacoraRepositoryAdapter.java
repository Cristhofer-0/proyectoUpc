package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.util.List;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.domain.entity.EntradaBitacora;
import com.proyectoupc.siget.domain.repository.TicketsPorts;
import com.proyectoupc.siget.infrastructure.persistence.entity.BitacoraJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.entity.TicketJpaEntity;
import com.proyectoupc.siget.infrastructure.persistence.mapper.TicketMapper;
import com.proyectoupc.siget.infrastructure.persistence.repository.BitacoraJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.TicketJpaRepository;
import com.proyectoupc.siget.infrastructure.persistence.repository.UsuarioJpaRepository;

/**
 * Adaptador del puerto {@code BitacoraRepository}. Solo permite escribir
 * (append-only) y leer.
 */
@Component
public class BitacoraRepositoryAdapter implements TicketsPorts.BitacoraRepository {

    private final BitacoraJpaRepository bitacora;
    private final TicketJpaRepository tickets;
    private final UsuarioJpaRepository usuarios;

    public BitacoraRepositoryAdapter(BitacoraJpaRepository bitacora, TicketJpaRepository tickets,
                                     UsuarioJpaRepository usuarios) {
        this.bitacora = bitacora;
        this.tickets = tickets;
        this.usuarios = usuarios;
    }

    @Override
    @Transactional
    public EntradaBitacora guardar(EntradaBitacora entrada) {
        BitacoraJpaEntity entidad = new BitacoraJpaEntity();
        entidad.setTicket(tickets.findById(entrada.ticketId())
                .orElseThrow(() -> new IllegalStateException("El ticket no existe.")));
        entidad.setTipo(entrada.tipo());
        entidad.setAutor(usuarios.findById(entrada.autorId())
                .orElseThrow(() -> new IllegalStateException("El autor no existe.")));
        entidad.setCreadoEn(entrada.creadoEn());
        entidad.setComentario(entrada.comentario());
        entidad.setEstadoAnteriorId(entrada.estadoAnteriorId());
        entidad.setEstadoNuevoId(entrada.estadoNuevoId());
        entidad.setTecnicoAnteriorId(entrada.tecnicoAnteriorId());
        entidad.setTecnicoNuevoId(entrada.tecnicoNuevoId());
        entidad.setImagenObjectKey(entrada.imagenObjectKey());
        entidad.setImagenNombre(entrada.imagenNombre());
        entidad.setImagenContentType(entrada.imagenContentType());
        return TicketMapper.aDominio(bitacora.save(entidad));
    }

    @Override
    @Transactional(readOnly = true)
    public List<EntradaBitacora> listarPorTicket(Long ticketId) {
        return bitacora.findByTicketIdOrderByCreadoEnAscIdAsc(ticketId).stream()
                .map(TicketMapper::aDominio).toList();
    }
}
