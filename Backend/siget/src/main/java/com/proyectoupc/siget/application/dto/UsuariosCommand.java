package com.proyectoupc.siget.application.dto;

/**
 * Comandos de escritura de usuarios (RN-USU-01..05).
 *
 * {@code password} solo viaja en las operaciones de escritura, nunca en las
 * respuestas.
 */
public final class UsuariosCommand {

    private UsuariosCommand() {
    }

    public record CrearUsuarioCommand(String nombres, String apellidos, String correo,
                                      String password, Long rolId, Boolean activo) {
    }

    public record ActualizarUsuarioCommand(String nombres, String apellidos, String correo,
                                           String password, Long rolId, Boolean activo) {
    }
}
