package com.proyectoupc.siget.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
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
            @Schema(description = "Correo electronico del usuario", example = "admin@siget.local")
            @NotBlank(message = "El correo es obligatorio.")
            @Email(message = "El correo no tiene un formato valido.")
            String email,

            @Schema(description = "Contrasena de acceso", example = "Admin12345")
            @NotBlank(message = "La contrasena es obligatoria.")
            String password) {
    }

    /** POST /api/tickets */
    public record RegistrarTicketRequest(
            @Schema(description = "Titulo breve del incidente o solicitud", example = "Falla de acceso al correo corporativo")
            @NotBlank(message = "El titulo es obligatorio.")
            @Size(min = 5, max = 150, message = "El titulo debe tener entre 5 y 150 caracteres.")
            String titulo,

            @Schema(description = "Descripcion detallada del problema reportado", example = "Al iniciar sesion en el cliente de correo aparece error de autenticacion desde las 09:00.")
            @NotBlank(message = "La descripcion es obligatoria.")
            @Size(min = 10, max = 4000, message = "La descripcion debe tener entre 10 y 4000 caracteres.")
            String descripcion,

            @Schema(description = "Identificador de la categoria del ticket", example = "1")
            @NotNull(message = "La categoria es obligatoria.")
            Long categoriaId,

            @Schema(description = "Identificador de la prioridad del ticket", example = "2")
            @NotNull(message = "La prioridad es obligatoria.")
            Long prioridadId) {
    }

    /** PUT /api/tickets/{id}/asignacion */
    public record AsignarTicketRequest(
            @Schema(description = "Identificador del tecnico asignado", example = "3")
            @NotNull(message = "El tecnico es obligatorio.")
            Long tecnicoId) {
    }

    /** PATCH /api/tickets/{id}/estado */
    public record CambiarEstadoRequest(
            @Schema(description = "Codigo del estado destino", example = "EN_PROCESO")
            @NotBlank(message = "El estado es obligatorio.")
            String estado,

            @Schema(description = "Comentario opcional que justifica el cambio de estado", example = "Se inicia revision del incidente en el servidor de correo.")
            @Size(max = 4000, message = "El comentario no puede superar los 4000 caracteres.")
            String comentario) {
    }

    /** POST /api/tickets/{id}/bitacora */
    public record RegistrarBitacoraRequest(
            @Schema(description = "Tipo de entrada en la bitacora", example = "COMENTARIO")
            String tipo,

            @Schema(description = "Detalle del comentario o avance registrado", example = "Se restablecio la sesion y se solicito validacion al usuario.")
            @NotBlank(message = "El comentario es obligatorio.")
            @Size(max = 4000, message = "El comentario no puede superar los 4000 caracteres.")
            String comentario) {
    }

    /** POST /api/tickets/{id}/reapertura */
    public record ReaperturaRequest(
            @Schema(description = "Motivo de la reapertura del ticket", example = "El problema volvio a presentarse al reiniciar el equipo.")
            @NotBlank(message = "El motivo es obligatorio.")
            @Size(min = 10, max = 2000, message = "El motivo debe tener entre 10 y 2000 caracteres.")
            String motivo) {
    }

    /** POST /api/usuarios */
    public record CrearUsuarioRequest(
            @Schema(description = "Nombres del usuario", example = "Carlos Andres")
            @NotBlank(message = "Los nombres son obligatorios.")
            String nombres,

            @Schema(description = "Apellidos del usuario", example = "Perez Gomez")
            @NotBlank(message = "Los apellidos son obligatorios.")
            String apellidos,

            @Schema(description = "Correo electronico unico del usuario", example = "carlos.perez@siget.local")
            @NotBlank(message = "El correo es obligatorio.")
            @Email(message = "El correo no tiene un formato valido.")
            String correo,

            @Schema(description = "Contrasena inicial (minimo 8 caracteres)", example = "Soporte2026!")
            @NotBlank(message = "La contrasena es obligatoria.")
            @Size(min = 8, message = "La contrasena debe tener al menos 8 caracteres.")
            String password,

            @Schema(description = "Identificador del rol asignado", example = "2")
            @NotNull(message = "El rol es obligatorio.")
            Long rolId,

            @Schema(description = "Indica si el usuario se crea activo", example = "true")
            Boolean activo) {
    }

    /** PUT /api/usuarios/{id} */
    public record ActualizarUsuarioRequest(
            @Schema(description = "Nombres del usuario", example = "Carlos Andres")
            String nombres,

            @Schema(description = "Apellidos del usuario", example = "Perez Gomez")
            String apellidos,

            @Schema(description = "Correo electronico del usuario", example = "carlos.perez@siget.local")
            @Email(message = "El correo no tiene un formato valido.")
            String correo,

            @Schema(description = "Nueva contrasena opcional (minimo 8 caracteres)", example = "NuevaClave2026!")
            @Size(min = 8, message = "La contrasena debe tener al menos 8 caracteres.")
            String password,

            @Schema(description = "Identificador del rol asignado", example = "2")
            Long rolId,

            @Schema(description = "Estado activo o inactivo del usuario", example = "true")
            Boolean activo) {
    }

    /** POST/PUT /api/categorias */
    public record CategoriaRequest(
            @Schema(description = "Nombre de la categoria", example = "Redes y Conectividad")
            @NotBlank(message = "El nombre es obligatorio.")
            String nombre,

            @Schema(description = "Descripcion de la categoria", example = "Incidentes relacionados con Wi-Fi, VPN y cableado estructurado.")
            String descripcion,

            @Schema(description = "Indica si la categoria esta activa", example = "true")
            Boolean activo) {
    }

    /** POST/PUT /api/prioridades */
    public record PrioridadRequest(
            @Schema(description = "Nombre de la prioridad", example = "Alta")
            @NotBlank(message = "El nombre es obligatorio.")
            String nombre,

            @Schema(description = "Nivel numerico de prioridad", example = "3")
            Integer nivel,

            @Schema(description = "Tiempo maximo de primera respuesta en minutos", example = "30")
            Integer tiempoRespuestaMin,

            @Schema(description = "Tiempo maximo de resolucion en minutos", example = "240")
            Integer tiempoResolucionMin,

            @Schema(description = "Descripcion de la prioridad", example = "Afecta a multiples usuarios o a un servicio critico.")
            String descripcion,

            @Schema(description = "Indica si la prioridad esta activa", example = "true")
            Boolean activo) {
    }

    /** POST/PUT /api/estados */
    public record EstadoRequest(
            @Schema(description = "Nombre del estado", example = "En Proceso")
            @NotBlank(message = "El nombre es obligatorio.")
            String nombre,

            @Schema(description = "Descripcion del estado", example = "El ticket se encuentra en atencion por el tecnico asignado.")
            String descripcion,

            @Schema(description = "Color hexadecimal para mostrar en la interfaz", example = "#2563EB")
            String color,

            @Schema(description = "Orden de visualizacion en el flujo", example = "2")
            Integer orden,

            @Schema(description = "Indica si el estado esta activo", example = "true")
            Boolean activo) {
    }
}
