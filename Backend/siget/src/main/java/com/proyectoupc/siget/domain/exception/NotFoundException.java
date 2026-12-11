package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * El recurso solicitado no existe. Se responde con 404.
 */
public class NotFoundException extends DomainException {

    public NotFoundException(String mensaje) {
        super(CodigoError.RECURSO_NO_ENCONTRADO, mensaje);
    }
}
