package com.proyectoupc.siget.domain.enums;

/**
 * Permisos granulares del sistema (PLAN.md 8.3).
 *
 * Vive en el nucleo compartido porque los usa la autorizacion de todos los
 * modulos.
 */
public enum CodigoPermiso {

    TICKET_CREAR,
    TICKET_VER_PROPIOS,
    TICKET_VER_ASIGNADOS,
    TICKET_VER_TODOS,
    TICKET_ASIGNAR,
    TICKET_CAMBIAR_ESTADO,
    TICKET_REABRIR,
    BITACORA_ESCRIBIR,
    BITACORA_VER,
    CATALOGO_ADMIN,
    USUARIO_ADMIN,
    REPORTE_VER
}
