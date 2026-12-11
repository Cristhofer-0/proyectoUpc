package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * Credenciales invalidas. Se responde con 401 y un mensaje generico
 * (RN-AUT-02: no se revela cual de las dos fallo).
 */
public class CredencialesInvalidasException extends DomainException {

    public CredencialesInvalidasException() {
        super(CodigoError.CREDENCIALES_INVALIDAS, "Las credenciales no son correctas.");
    }
}
