package com.proyectoupc.siget.api.controller;

import java.io.IOException;
import java.time.LocalDate;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.proyectoupc.siget.api.dto.ApiRequests.AsignarTicketRequest;
import com.proyectoupc.siget.api.dto.ApiRequests.CambiarEstadoRequest;
import com.proyectoupc.siget.api.dto.ApiRequests.RegistrarBitacoraRequest;
import com.proyectoupc.siget.api.dto.ApiRequests.RegistrarTicketRequest;
import com.proyectoupc.siget.api.dto.ApiRequests.ReaperturaRequest;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.ApiError;
import com.proyectoupc.siget.application.dto.CriterioListadoTickets;
import com.proyectoupc.siget.application.dto.PaginaResultado;
import com.proyectoupc.siget.application.dto.PaginaSolicitud;
import com.proyectoupc.siget.application.dto.TicketsCommand.AsignarTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.CambiarEstadoCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.ImagenAdjuntaCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.RegistrarBitacoraCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.RegistrarTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsCommand.ReabrirTicketCommand;
import com.proyectoupc.siget.application.dto.TicketsDto.BitacoraDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketDetalleDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.TicketResumenDTO;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.AsignarTicketUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.CambiarEstadoTicketUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ListarBitacoraUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ListarTicketsUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ObtenerDetalleTicketUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ObtenerTransicionesUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.ReabrirTicketUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.RegistrarBitacoraUseCase;
import com.proyectoupc.siget.application.port.in.TicketsUseCases.RegistrarTicketUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

import java.util.List;

/**
 * HU-002 a HU-006 y HU-010: ciclo de vida del ticket.
 */
@RestController
@RequestMapping("/api/tickets")
@Tag(name = "Tickets", description = "Registro, consulta, asignacion, cambio de estado, reapertura y bitacora de tickets")
public class TicketController {

    private final RegistrarTicketUseCase registrarTicket;
    private final ListarTicketsUseCase listarTickets;
    private final ObtenerDetalleTicketUseCase obtenerDetalle;
    private final AsignarTicketUseCase asignarTicket;
    private final CambiarEstadoTicketUseCase cambiarEstado;
    private final ObtenerTransicionesUseCase obtenerTransiciones;
    private final ReabrirTicketUseCase reabrirTicket;
    private final RegistrarBitacoraUseCase registrarBitacora;
    private final ListarBitacoraUseCase listarBitacora;

    public TicketController(RegistrarTicketUseCase registrarTicket,
                            ListarTicketsUseCase listarTickets,
                            ObtenerDetalleTicketUseCase obtenerDetalle,
                            AsignarTicketUseCase asignarTicket,
                            CambiarEstadoTicketUseCase cambiarEstado,
                            ObtenerTransicionesUseCase obtenerTransiciones,
                            ReabrirTicketUseCase reabrirTicket,
                            RegistrarBitacoraUseCase registrarBitacora,
                            ListarBitacoraUseCase listarBitacora) {
        this.registrarTicket = registrarTicket;
        this.listarTickets = listarTickets;
        this.obtenerDetalle = obtenerDetalle;
        this.asignarTicket = asignarTicket;
        this.cambiarEstado = cambiarEstado;
        this.obtenerTransiciones = obtenerTransiciones;
        this.reabrirTicket = reabrirTicket;
        this.registrarBitacora = registrarBitacora;
        this.listarBitacora = listarBitacora;
    }

    @PostMapping
    @Operation(summary = "Registra un ticket nuevo")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Ticket registrado correctamente"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para registrar tickets",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Categoria o prioridad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<TicketDetalleDTO> registrar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @Valid @RequestBody RegistrarTicketRequest peticion) {
        TicketDetalleDTO detalle = registrarTicket.ejecutar(actor, new RegistrarTicketCommand(
                peticion.titulo(), peticion.descripcion(), peticion.categoriaId(),
                peticion.prioridadId()));
        return ResponseEntity.status(201)
                .header("Location", "/api/tickets/" + detalle.ticket().id())
                .body(detalle);
    }

    @GetMapping
    @Operation(summary = "Lista los tickets con filtros, orden y paginacion")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado paginado de tickets"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<PaginaResultado<TicketResumenDTO>> listar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) Long prioridadId,
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) Long tecnicoId,
            @RequestParam(required = false) LocalDate desde,
            @RequestParam(required = false) LocalDate hasta,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean sinAsignar,
            @RequestParam(required = false) Boolean vencido,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        PaginaSolicitud paginacion = PaginaSolicitud.de(page, size, sort);
        CriterioListadoTickets criterio = new CriterioListadoTickets(estado, prioridadId, categoriaId,
                tecnicoId, desde, hasta, q, sinAsignar, vencido, null, null, java.time.Instant.now(),
                paginacion);
        return ResponseEntity.ok(listarTickets.ejecutar(actor, criterio));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalle del ticket con bitacora, SLA y acciones permitidas")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Detalle del ticket"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para ver este ticket",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Ticket no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<TicketDetalleDTO> detalle(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(obtenerDetalle.ejecutar(actor, id));
    }

    @PutMapping("/{id}/asignacion")
    @Operation(summary = "Asigna o reasigna el ticket a un tecnico")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Ticket asignado correctamente"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para asignar tickets",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Ticket o tecnico no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Asignacion no valida por estado o rol del tecnico",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<TicketDetalleDTO> asignar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody AsignarTicketRequest peticion) {
        return ResponseEntity.ok(asignarTicket.ejecutar(actor, id,
                new AsignarTicketCommand(peticion.tecnicoId())));
    }

    @PatchMapping("/{id}/estado")
    @Operation(summary = "Cambia el estado del ticket aplicando la matriz de transiciones")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Estado actualizado correctamente"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para cambiar el estado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Ticket o estado no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Transicion de estado no permitida",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<TicketDetalleDTO> cambiarEstado(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody CambiarEstadoRequest peticion) {
        return ResponseEntity.ok(cambiarEstado.ejecutar(actor, id,
                new CambiarEstadoCommand(peticion.estado(), peticion.comentario())));
    }

    @GetMapping("/{id}/transiciones")
    @Operation(summary = "Transiciones disponibles desde el estado actual")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista de estados destino permitidos"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para ver este ticket",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Ticket no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<List<String>> transiciones(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(obtenerTransiciones.ejecutar(actor, id));
    }

    @PostMapping("/{id}/reapertura")
    @Operation(summary = "Reabre un ticket resuelto o cerrado")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Ticket reabierto correctamente"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para reabrir este ticket",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Ticket no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Reapertura no permitida por estado o plazo vencido",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<TicketDetalleDTO> reabrir(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody ReaperturaRequest peticion) {
        return ResponseEntity.ok(reabrirTicket.ejecutar(actor, id,
                new ReabrirTicketCommand(peticion.motivo())));
    }

    @GetMapping("/{id}/bitacora")
    @Operation(summary = "Historial del ticket en orden cronologico")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Entradas de la bitacora del ticket"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para consultar la bitacora",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Ticket no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<List<BitacoraDTO>> bitacora(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(listarBitacora.ejecutar(actor, id));
    }

    @PostMapping(value = "/{id}/bitacora", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Registra un comentario o avance en la bitacora")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Entrada registrada en la bitacora"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para comentar en este ticket",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Ticket no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<BitacoraDTO> registrarBitacora(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody RegistrarBitacoraRequest peticion) {
        BitacoraDTO entrada = registrarBitacora.ejecutar(actor, id, new RegistrarBitacoraCommand(
                peticion.tipo(), peticion.comentario()));
        return ResponseEntity.status(201).body(entrada);
    }

    @PostMapping(value = "/{id}/bitacora", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Registra un comentario o avance con imagen adjunta (MinIO / S3)")
    public ResponseEntity<BitacoraDTO> registrarBitacoraConImagen(
            @AuthenticationPrincipal ActorAutenticado actor,
            @PathVariable Long id,
            @RequestParam("comentario") String comentario,
            @RequestParam(value = "tipo", defaultValue = "COMENTARIO") String tipo,
            @RequestPart(value = "imagen", required = false) MultipartFile imagen) throws IOException {
        ImagenAdjuntaCommand adjunto = (imagen != null && !imagen.isEmpty())
                ? new ImagenAdjuntaCommand(imagen.getOriginalFilename(), imagen.getContentType(), imagen.getBytes())
                : null;
        BitacoraDTO entrada = registrarBitacora.ejecutar(actor, id,
                new RegistrarBitacoraCommand(tipo, comentario, adjunto));
        return ResponseEntity.status(201).body(entrada);
    }
}
