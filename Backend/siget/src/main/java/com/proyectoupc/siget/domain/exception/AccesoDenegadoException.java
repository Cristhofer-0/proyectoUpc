package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * El actor no tiene permiso sobre el recurso. Se responde con 403.
 */
public class AccesoDenegadoException extends DomainException {

    public AccesoDenegadoException(String mensaje) {
        super(CodigoError.ACCESO_DENEGADO, mensaje);
    }
}
