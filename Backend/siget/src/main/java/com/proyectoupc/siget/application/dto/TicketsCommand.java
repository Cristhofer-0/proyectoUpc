package com.proyectoupc.siget.application.dto;

/**
 * Comandos y consultas de entrada del modulo de tickets.
 *
 * Solo contienen lo que el cliente puede enviar: nunca el estado, el codigo,
 * el tecnico ni las fechas (TD-08).
 */
public final class TicketsCommand {

    private TicketsCommand() {
    }

    /** RN-REG-02. */
    public record RegistrarTicketCommand(String titulo, String descripcion,
                                         Long categoriaId, Long prioridadId) {
    }

    /** RN-ASG-02. */
    public record AsignarTicketCommand(Long tecnicoId) {
    }

    /** RN-EST-01: {@code estado} es el codigo del estado destino. */
    public record CambiarEstadoCommand(String estado, String comentario) {
    }

    /** RN-BIT-02: tipo COMENTARIO o AVANCE. */
    public record RegistrarBitacoraCommand(String tipo, String comentario) {
    }

    /** RN-REA-03. */
    public record ReabrirTicketCommand(String motivo) {
    }
}
