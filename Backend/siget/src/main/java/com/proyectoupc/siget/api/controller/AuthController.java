package com.proyectoupc.siget.api.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.proyectoupc.siget.api.dto.ApiRequests.LoginRequest;
import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.AuthDto.Credenciales;
import com.proyectoupc.siget.application.dto.AuthDto.SesionDTO;
import com.proyectoupc.siget.application.dto.AuthDto.UsuarioSesionDTO;
import com.proyectoupc.siget.application.port.in.AuthUseCases.IniciarSesionUseCase;
import com.proyectoupc.siget.application.port.in.AuthUseCases.ObtenerUsuarioActualUseCase;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HU-001: autenticacion.
 */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticacion")
public class AuthController {

    private final IniciarSesionUseCase iniciarSesion;
    private final ObtenerUsuarioActualUseCase usuarioActual;

    public AuthController(IniciarSesionUseCase iniciarSesion,
                          ObtenerUsuarioActualUseCase usuarioActual) {
        this.iniciarSesion = iniciarSesion;
        this.usuarioActual = usuarioActual;
    }

    @PostMapping("/login")
    @Operation(summary = "Inicia sesion y devuelve el token JWT")
    public ResponseEntity<SesionDTO> login(@Valid @RequestBody LoginRequest peticion) {
        return ResponseEntity.ok(iniciarSesion.ejecutar(
                new Credenciales(peticion.email(), peticion.password())));
    }

    @GetMapping("/me")
    @Operation(summary = "Devuelve el usuario de la sesion con su rol y permisos")
    public ResponseEntity<UsuarioSesionDTO> me(@AuthenticationPrincipal ActorAutenticado actor) {
        return ResponseEntity.ok(usuarioActual.ejecutar(actor.id()));
    }
}
