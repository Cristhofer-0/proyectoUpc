package com.proyectoupc.siget.domain.exception;

import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * Ya existe un registro del catalogo con ese nombre (RN-CAT-02).
 */
public class CatalogoDuplicadoException extends BusinessRuleException {

    public CatalogoDuplicadoException(String tipo, String nombre) {
        super(CodigoError.CATALOGO_DUPLICADO,
                "Ya existe " + tipo + " con el nombre \"" + nombre + "\".");
    }
}
