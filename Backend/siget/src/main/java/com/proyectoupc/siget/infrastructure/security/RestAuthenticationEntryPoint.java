package com.proyectoupc.siget.infrastructure.security;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import com.proyectoupc.siget.application.dto.ApiError;
import com.proyectoupc.siget.domain.enums.CodigoError;

import tools.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Respuestas 401 y 403 en JSON (RN-AUT-04, RN-AUT-05), nunca paginas HTML.
 */
@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    public RestAuthenticationEntryPoint(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                         AuthenticationException excepcion) throws IOException {
        escribir(response, request, CodigoError.TOKEN_INVALIDO,
                "Debes iniciar sesion y enviar un token JWT valido.");
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
                       AccessDeniedException excepcion) throws IOException {
        escribir(response, request, CodigoError.ACCESO_DENEGADO,
                "No tienes permisos suficientes para esta operacion.");
    }

    private void escribir(HttpServletResponse response, HttpServletRequest request,
                          CodigoError codigo, String mensaje) throws IOException {
        response.setStatus(codigo.estado());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(),
                new ApiError(Instant.now(), codigo.estado(), codigo.name(), mensaje,
                        request.getRequestURI(), List.of()));
    }
}
