package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.time.Instant;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import com.proyectoupc.siget.domain.repository.TicketsPorts;
import com.proyectoupc.siget.domain.valueobject.CodigoTicket;

/**
 * Genera el codigo correlativo del ticket a partir de la secuencia de la base
 * de datos: la unicidad la garantiza la BD, no la aplicacion (TD-05).
 */
@Component
public class GeneradorCodigoTicketAdapter implements TicketsPorts.GeneradorCodigoTicket {

    private final JdbcTemplate jdbc;

    public GeneradorCodigoTicketAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public CodigoTicket generar(Instant ahora) {
        Long secuencia = jdbc.queryForObject("SELECT nextval('ticket_codigo_seq')", Long.class);
        int anio = ahora.atZone(java.time.ZoneOffset.UTC).getYear();
        return CodigoTicket.generar(anio, secuencia);
    }
}
