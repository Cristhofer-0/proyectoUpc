package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * La asignacion pedida no es valida: el ticket ya tiene ese tecnico, esta
 * cerrado o el destino no es un tecnico activo (RN-ASG-03, RN-ASG-04).
 */
public class AsignacionInvalidaException extends BusinessRuleException {

    public AsignacionInvalidaException(String mensaje) {
        super(CodigoError.ASIGNACION_INVALIDA, mensaje);
    }
}
