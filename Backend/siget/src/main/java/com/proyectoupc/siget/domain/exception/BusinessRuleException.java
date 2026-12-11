package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * Violacion de una regla de negocio. Se responde con 409.
 */
public class BusinessRuleException extends DomainException {

    public BusinessRuleException(CodigoError codigo, String mensaje) {
        super(codigo, mensaje);
    }
}
