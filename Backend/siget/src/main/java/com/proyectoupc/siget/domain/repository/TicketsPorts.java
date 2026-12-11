package com.proyectoupc.siget.domain.repository;

import com.proyectoupc.siget.application.dto.CriterioListadoTickets;
import com.proyectoupc.siget.application.dto.TicketsDto;
import com.proyectoupc.siget.domain.entity.Ticket;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;

import java.util.List;
import java.util.Optional;

import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.application.dto.TicketsDto.UsuarioDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.UsuarioResumenDTO;
import com.proyectoupc.siget.domain.entity.EntradaBitacora;

/**
 * Puertos de salida del modulo de tickets (PLAN.md 3.2).
 *
 * Los implementa la capa de infraestructura. Los tickets consultan catálogos y
 * usuarios **solo** a traves de estos puertos, nunca de repositorios ajenos.
 */
public final class TicketsPorts {

    private TicketsPorts() {
    }

    /** Persistencia de los tickets. */
    public interface TicketRepository {
        Optional<com.proyectoupc.siget.domain.entity.Ticket> buscarPorId(Long id);

        com.proyectoupc.siget.domain.entity.Ticket guardar(
                com.proyectoupc.siget.domain.entity.Ticket ticket);

        List<com.proyectoupc.siget.domain.entity.Ticket> listar(
                com.proyectoupc.siget.application.dto.CriterioListadoTickets criterio,
                int offset, int limit);

        long contar(com.proyectoupc.siget.application.dto.CriterioListadoTickets criterio);
    }

    /** Persistencia de la bitacora (append-only). */
    public interface BitacoraRepository {
        EntradaBitacora guardar(EntradaBitacora entrada);

        List<EntradaBitacora> listarPorTicket(Long ticketId);
    }

    /** Genera el codigo correlativo desde la secuencia de la base de datos. */
    public interface GeneradorCodigoTicket {
        com.proyectoupc.siget.domain.valueobject.CodigoTicket generar(java.time.Instant ahora);
    }

    /** Matriz de transiciones (tabla {@code transiciones}). */
    public interface ConsultaTransiciones {
        List<Transicion> todas();
    }

    /** Consulta de catalogos y usuarios para completar las respuestas. */
    public interface ConsultaCatalogos {
        Optional<Categoria> categoria(Long id);

        Optional<Prioridad> prioridad(Long id);

        Optional<Estado> estado(Long id);

        Optional<Estado> estadoPorCodigo(String codigo);

        Optional<Estado> estadoInicial();
    }

    public interface ConsultaUsuarios {
        Optional<UsuarioResumenDTO> resumen(Long id);

        Optional<UsuarioDTO> usuario(Long id);
    }
}
