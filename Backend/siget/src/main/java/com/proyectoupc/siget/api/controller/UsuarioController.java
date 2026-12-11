package com.proyectoupc.siget.api.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.proyectoupc.siget.api.dto.ApiRequests.ActualizarUsuarioRequest;
import com.proyectoupc.siget.api.dto.ApiRequests.CrearUsuarioRequest;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.ApiError;
import com.proyectoupc.siget.application.dto.PaginaResultado;
import com.proyectoupc.siget.application.dto.PaginaSolicitud;
import com.proyectoupc.siget.application.dto.UsuariosCommand.ActualizarUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosCommand.CrearUsuarioCommand;
import com.proyectoupc.siget.application.dto.UsuariosDto.RolDTO;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioDTO;
import com.proyectoupc.siget.application.dto.UsuariosDto.UsuarioResumenDTO;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases.GestionarUsuariosUseCase;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases.ListarRolesUseCase;
import com.proyectoupc.siget.application.port.in.UsuariosUseCases.ListarTecnicosUseCase;
import com.proyectoupc.siget.domain.enums.CodigoRol;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HU-011: gestion de usuarios y roles.
 */
@RestController
@RequestMapping("/api/usuarios")
@Tag(name = "Usuarios", description = "Gestion de usuarios, tecnicos y catalogo de roles")
public class UsuarioController {

    private final GestionarUsuariosUseCase usuarios;
    private final ListarTecnicosUseCase listarTecnicos;
    private final ListarRolesUseCase listarRoles;

    public UsuarioController(GestionarUsuariosUseCase usuarios, ListarTecnicosUseCase listarTecnicos,
                             ListarRolesUseCase listarRoles) {
        this.usuarios = usuarios;
        this.listarTecnicos = listarTecnicos;
        this.listarRoles = listarRoles;
    }

    @GetMapping
    @Operation(summary = "Lista los usuarios con filtros y paginacion")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado paginado de usuarios"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para listar usuarios",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<PaginaResultado<UsuarioDTO>> listar(
            @AuthenticationPrincipal ActorAutenticado actor,
            @RequestParam(required = false) CodigoRol rol,
            @RequestParam(required = false) Boolean activo,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        return ResponseEntity.ok(usuarios.listar(actor, rol, activo, q,
                PaginaSolicitud.de(page, size, sort)));
    }

    @GetMapping("/tecnicos")
    @Operation(summary = "Lista los tecnicos activos para el combo de asignacion")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Listado de tecnicos activos"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<List<UsuarioResumenDTO>> tecnicos(
            @AuthenticationPrincipal ActorAutenticado actor) {
        return ResponseEntity.ok(listarTecnicos.ejecutar(actor));
    }

    @GetMapping("/roles")
    @Operation(summary = "Lista el catalogo de roles")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Catalogo de roles"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<List<RolDTO>> roles(@AuthenticationPrincipal ActorAutenticado actor) {
        return ResponseEntity.ok(listarRoles.ejecutar(actor));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un usuario")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuario encontrado"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para consultar usuarios",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<UsuarioDTO> obtener(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        return ResponseEntity.ok(usuarios.obtener(actor, id));
    }

    @PostMapping
    @Operation(summary = "Crea un usuario")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Usuario creado"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para crear usuarios",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Correo ya registrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<UsuarioDTO> crear(
            @AuthenticationPrincipal ActorAutenticado actor,
            @Valid @RequestBody CrearUsuarioRequest peticion) {
        return ResponseEntity.status(201).body(usuarios.crear(actor, new CrearUsuarioCommand(
                peticion.nombres(), peticion.apellidos(), peticion.correo(), peticion.password(),
                peticion.rolId(), peticion.activo())));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualiza un usuario")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuario actualizado"),
            @ApiResponse(responseCode = "400", description = "Datos invalidos",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para actualizar usuarios",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Correo duplicado o conflicto de negocio",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<UsuarioDTO> actualizar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id,
            @Valid @RequestBody ActualizarUsuarioRequest peticion) {
        return ResponseEntity.ok(usuarios.actualizar(actor, id, new ActualizarUsuarioCommand(
                peticion.nombres(), peticion.apellidos(), peticion.correo(), peticion.password(),
                peticion.rolId(), peticion.activo())));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Da de baja el usuario (logico)")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Usuario desactivado"),
            @ApiResponse(responseCode = "401", description = "No autenticado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Sin permisos para desactivar usuarios",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "El usuario tiene tickets abiertos asignados",
                    content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal ActorAutenticado actor, @PathVariable Long id) {
        usuarios.desactivar(actor, id);
        return ResponseEntity.noContent().build();
    }
}
