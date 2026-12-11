package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * El ticket no es reabrible: estado no elegible o fuera de la ventana
 * configurada (RN-REA-02, RN-REA-06).
 */
public class ReaperturaNoPermitidaException extends BusinessRuleException {

    public ReaperturaNoPermitidaException(String mensaje) {
        super(CodigoError.REAPERTURA_NO_PERMITIDA, mensaje);
    }
}
