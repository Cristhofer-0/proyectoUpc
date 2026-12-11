package com.proyectoupc.siget.domain.service;

import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.entity.Ticket;

/**
 * Autorizacion por recurso sobre un ticket concreto (PLAN.md 8.2).
 *
 * Regla fina: el rol da el permiso grueso y el dominio comprueba la
 * propiedad del recurso (dueno o tecnico asignado).
 *
 * Solo recibe el rol y el id del actor: el dominio no depende de la capa de
 * aplicacion.
 */
public final class PoliticaAccesoTicket {

    private PoliticaAccesoTicket() {
    }

    /** RN-LIS-01 / RN-DET-01: que tickets puede ver el actor. */
    public static boolean puedeVer(CodigoRol rol, Long actorId, Ticket ticket) {
        if (rol == CodigoRol.COORDINADOR || rol == CodigoRol.ADMINISTRADOR) {
            return true;
        }
        if (rol == CodigoRol.SOLICITANTE) {
            return ticket.esPropioDe(actorId);
        }
        // TECNICO: los asignados a el y los que el mismo registro.
        return ticket.estaAsignadoA(actorId) || ticket.esPropioDe(actorId);
    }

    /** RN-EST-02: puede el actor operar sobre el ticket (cambiar estado, comentar). */
    public static boolean puedeOperar(CodigoRol rol, Long actorId, Ticket ticket) {
        if (rol == CodigoRol.COORDINADOR || rol == CodigoRol.ADMINISTRADOR) {
            return true;
        }
        return rol == CodigoRol.TECNICO && ticket.estaAsignadoA(actorId);
    }

    /** RN-ASG-01: asignar y reasignar es del coordinador y del administrador. */
    public static boolean puedeAsignar(CodigoRol rol) {
        return rol == CodigoRol.COORDINADOR || rol == CodigoRol.ADMINISTRADOR;
    }

    /** RN-REA-01: solo el solicitante dueno reabre su ticket. */
    public static boolean puedeReabrir(CodigoRol rol, Long actorId, Ticket ticket) {
        return rol == CodigoRol.SOLICITANTE && ticket.esPropioDe(actorId);
    }
}
