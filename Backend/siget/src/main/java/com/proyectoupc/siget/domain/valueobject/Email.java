package com.proyectoupc.siget.domain.valueobject;

import java.util.regex.Pattern;

import com.proyectoupc.siget.domain.exception.BusinessRuleException;
import com.proyectoupc.siget.domain.enums.CodigoError;

/**
 * Valor de correo electronico (value object).
 *
 * Se normaliza a minusculas (RN-USU-02) y solo acepta un formato valido.
 */
public record Email(String valor) {

    private static final Pattern FORMATO = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    public Email {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException("El correo es obligatorio.");
        }
        String normalizado = valor.trim().toLowerCase();
        if (!FORMATO.matcher(normalizado).matches()) {
            throw new IllegalArgumentException("El correo no tiene un formato valido.");
        }
        valor = normalizado;
    }

    public static Email de(String valor) {
        return new Email(valor);
    }

    @Override
    public String toString() {
        return valor;
    }

    /** El mismo correo en otra base de datos cuenta como duplicado (RN-USU-02). */
    public boolean esIgual(Email otro) {
        return otro != null && valor.equals(otro.valor);
    }

    /** Se reserva para reutilizar el codigo de error del dominio. */
    public static BusinessRuleException duplicado(String correo) {
        return new BusinessRuleException(CodigoError.EMAIL_DUPLICADO,
                "Ya existe un usuario registrado con el correo " + correo + ".");
    }
}
