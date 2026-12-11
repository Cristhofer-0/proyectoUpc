package com.proyectoupc.siget.domain.valueobject;

import java.time.Instant;
import java.util.regex.Pattern;

/**
 * Codigo visible del ticket: {@code TCK-AAAA-NNNNNN} (PLAN.md 5.1).
 *
 * La secuencia la garantiza la base de datos; aqui solo se valida el formato
 * (TD-05: la unicidad no depende de la aplicacion).
 */
public record CodigoTicket(String valor) {

    private static final Pattern FORMATO = Pattern.compile("^TCK-\\d{4}-\\d{6}$");

    public CodigoTicket {
        if (valor == null || !FORMATO.matcher(valor).matches()) {
            throw new IllegalArgumentException("El codigo de ticket no tiene un formato valido.");
        }
    }

    public static CodigoTicket de(String valor) {
        return new CodigoTicket(valor);
    }

    /** Arma el codigo a partir del anio y la secuencia de la base de datos. */
    public static CodigoTicket generar(int anio, long secuencia) {
        return new CodigoTicket("TCK-" + anio + "-" + String.format("%06d", secuencia));
    }

    public static CodigoTicket generar(Instant momento, long secuencia) {
        return generar(momento.atZone(java.time.ZoneOffset.UTC).getYear(), secuencia);
    }
}
