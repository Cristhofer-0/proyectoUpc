package com.proyectoupc.siget.domain.enums;

/**
 * Codigos de los estados de sistema del flujo de un ticket (PLAN.md 4.2).
 *
 * El catalogo de estados es administrable, asi que {@code Estado.codigo} es
 * texto libre; estos son los codigos de sistema que el dominio reconoce
 * (estado inicial, pausan el SLA, estado final y estado de reapertura).
 */
public enum CodigoEstado {

    NUEVO,
    EN_ANALISIS,
    EN_ATENCION,
    EN_ESPERA_TERCEROS,
    RESUELTO,
    CERRADO,
    REABIERTO;

    public String codigo() {
        return name();
    }
}
