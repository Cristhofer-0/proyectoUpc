package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * El usuario tiene tickets abiertos asignados y no puede desactivarse
 * (RN-USU-07).
 */
public class UsuarioConTicketsAbiertosException extends BusinessRuleException {

    public UsuarioConTicketsAbiertosException(String correo) {
        super(CodigoError.USUARIO_CON_TICKETS_ABIERTOS,
                "El usuario " + correo + " tiene tickets abiertos asignados; reasignalos antes de desactivarlo.");
    }
}
