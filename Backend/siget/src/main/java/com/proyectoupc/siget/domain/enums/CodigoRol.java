package com.proyectoupc.siget.domain.enums;

/**
 * Codigos de rol del sistema.
 *
 * Es parte del nucleo compartido ({@code shared.domain}) porque los usan la
 * autenticacion, los tickets y la administracion de usuarios; asi se evita
 * que un modulo dependa del dominio de otro modulo solo por un enum.
 */
public enum CodigoRol {

    SOLICITANTE,
    TECNICO,
    COORDINADOR,
    ADMINISTRADOR;

    /** El administrador puede hacer todo lo que hace el coordinador (D-02). */
    public boolean esSuperconjuntoDeCoordinador() {
        return this == ADMINISTRADOR;
    }
}
