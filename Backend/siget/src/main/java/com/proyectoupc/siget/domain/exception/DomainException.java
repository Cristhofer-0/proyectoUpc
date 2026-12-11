package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * Raiz de las excepciones de dominio.
 *
 * El dominio no conoce HTTP: transporta un {@link CodigoError} estable y el
 * handler web traduce ese codigo a la respuesta.
 */
public class DomainException extends RuntimeException {

    private final CodigoError codigo;

    public DomainException(CodigoError codigo, String mensaje) {
        super(mensaje);
        this.codigo = codigo;
    }

    public CodigoError codigo() {
        return codigo;
    }
}
