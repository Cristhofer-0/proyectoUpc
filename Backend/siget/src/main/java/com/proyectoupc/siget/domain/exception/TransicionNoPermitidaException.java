package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * La transicion solicitada no existe en la matriz de estados (RN-EST-01).
 *
 * El estado del ticket NO cambia y se responde 409.
 */
public class TransicionNoPermitidaException extends BusinessRuleException {

    public TransicionNoPermitidaException(String mensaje) {
        super(CodigoError.TRANSICION_NO_PERMITIDA, mensaje);
    }

    public static TransicionNoPermitidaException entre(String origen, String destino,
                                                      java.util.Collection<String> permitidas) {
        String lista = permitidas.isEmpty()
                ? "no tiene transiciones de salida; la unica forma de continuar es la reapertura"
                : "las transiciones permitidas son: " + String.join(", ", permitidas);
        return new TransicionNoPermitidaException(
                "No se puede pasar el ticket de \"" + origen + "\" a \"" + destino + "\": " + lista + ".");
    }
}
