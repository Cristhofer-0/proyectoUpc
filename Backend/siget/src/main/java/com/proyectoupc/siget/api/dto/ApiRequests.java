package com.proyectoupc.siget.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Cuerpos de las peticiones de la API.
 *
 * Solo contienen lo que el cliente puede enviar: nunca el estado, el codigo,
 * el autor ni las fechas del ticket (TD-08).
 */
public final class ApiRequests {

    private ApiRequests() {
    }

    /** POST /api/auth/login */
    public record LoginRequest(
            @NotBlank(message = "El correo es obligatorio.")
            @Email(message = "El correo no tiene un formato valido.")
            String email,

            @NotBlank(message = "La contrasena es obligatoria.")
            String password) {
    }

    /** POST /api/tickets */
    public record RegistrarTicketRequest(
            @NotBlank(message = "El titulo es obligatorio.")
            @Size(min = 5, max = 150, message = "El titulo debe tener entre 5 y 150 caracteres.")
            String titulo,

            @NotBlank(message = "La descripcion es obligatoria.")
            @Size(min = 10, max = 4000, message = "La descripcion debe tener entre 10 y 4000 caracteres.")
            String descripcion,

            @NotNull(message = "La categoria es obligatoria.")
            Long categoriaId,

            @NotNull(message = "La prioridad es obligatoria.")
            Long prioridadId) {
    }

    /** PUT /api/tickets/{id}/asignacion */
    public record AsignarTicketRequest(
            @NotNull(message = "El tecnico es obligatorio.")
            Long tecnicoId) {
    }

    /** PATCH /api/tickets/{id}/estado */
    public record CambiarEstadoRequest(
            @NotBlank(message = "El estado es obligatorio.")
            String estado,

            @Size(max = 4000, message = "El comentario no puede superar los 4000 caracteres.")
            String comentario) {
    }

    /** POST /api/tickets/{id}/bitacora */
    public record RegistrarBitacoraRequest(
            String tipo,

            @NotBlank(message = "El comentario es obligatorio.")
            @Size(max = 4000, message = "El comentario no puede superar los 4000 caracteres.")
            String comentario) {
    }

    /** POST /api/tickets/{id}/reapertura */
    public record ReaperturaRequest(
            @NotBlank(message = "El motivo es obligatorio.")
            @Size(min = 10, max = 2000, message = "El motivo debe tener entre 10 y 2000 caracteres.")
            String motivo) {
    }

    /** POST /api/usuarios */
    public record CrearUsuarioRequest(
            @NotBlank(message = "Los nombres son obligatorios.")
            String nombres,

            @NotBlank(message = "Los apellidos son obligatorios.")
            String apellidos,

            @NotBlank(message = "El correo es obligatorio.")
            @Email(message = "El correo no tiene un formato valido.")
            String correo,

            @NotBlank(message = "La contrasena es obligatoria.")
            @Size(min = 8, message = "La contrasena debe tener al menos 8 caracteres.")
            String password,

            @NotNull(message = "El rol es obligatorio.")
            Long rolId,

            Boolean activo) {
    }

    /** PUT /api/usuarios/{id} */
    public record ActualizarUsuarioRequest(
            String nombres,
            String apellidos,
            @Email(message = "El correo no tiene un formato valido.")
            String correo,
            @Size(min = 8, message = "La contrasena debe tener al menos 8 caracteres.")
            String password,
            Long rolId,
            Boolean activo) {
    }

    /** POST/PUT /api/categorias */
    public record CategoriaRequest(
            @NotBlank(message = "El nombre es obligatorio.")
            String nombre,
            String descripcion,
            Boolean activo) {
    }

    /** POST/PUT /api/prioridades */
    public record PrioridadRequest(
            @NotBlank(message = "El nombre es obligatorio.")
            String nombre,
            Integer nivel,
            Integer tiempoRespuestaMin,
            Integer tiempoResolucionMin,
            String descripcion,
            Boolean activo) {
    }

    /** POST/PUT /api/estados */
    public record EstadoRequest(
            @NotBlank(message = "El nombre es obligatorio.")
            String nombre,
            String descripcion,
            String color,
            Integer orden,
            Boolean activo) {
    }
}
