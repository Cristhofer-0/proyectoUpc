package com.proyectoupc.siget.api;

import com.proyectoupc.siget.application.dto.ApiError;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.http.converter.HttpMessageNotReadableException;

import com.proyectoupc.siget.domain.enums.CodigoError;
import com.proyectoupc.siget.domain.exception.DomainException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;

/**
 * Traductor unico de excepciones a respuestas {@link ApiError} (PLAN.md 9).
 *
 * Regla del plan: una violacion de regla de negocio es 409; un dato mal
 * formado es 400. Nunca se devuelve traza ni mensaje interno al cliente.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(DomainException.class)
    public ResponseEntity<ApiError> dominio(DomainException ex, HttpServletRequest request) {
        CodigoError codigo = ex.codigo();
        log.info("Error de dominio {} en {}: {}", codigo, request.getRequestURI(), ex.getMessage());
        return respuesta(codigo.estado(), codigo.name(), ex.getMessage(), request, List.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> validacion(MethodArgumentNotValidException ex,
                                               HttpServletRequest request) {
        List<ApiError.ErrorCampo> errores = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> new ApiError.ErrorCampo(error.getField(), mensajeDe(error)))
                .toList();
        return respuesta(400, CodigoError.VALIDACION_FALLIDA.name(),
                "Revisa los datos ingresados e intentalo de nuevo.", request, errores);
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ApiError> validacionParametros(HandlerMethodValidationException ex,
                                                          HttpServletRequest request) {
        return respuesta(400, CodigoError.VALIDACION_FALLIDA.name(),
                "Un parametro de la solicitud no es valido.", request, List.of());
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiError> restriccion(ConstraintViolationException ex,
                                                 HttpServletRequest request) {
        List<ApiError.ErrorCampo> errores = ex.getConstraintViolations().stream()
                .map(violacion -> new ApiError.ErrorCampo(
                        String.valueOf(violacion.getPropertyPath()), violacion.getMessage()))
                .toList();
        return respuesta(400, CodigoError.VALIDACION_FALLIDA.name(),
                "Revisa los datos ingresados e intentalo de nuevo.", request, errores);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiError> tipoIncorrecto(MethodArgumentTypeMismatchException ex,
                                                    HttpServletRequest request) {
        return respuesta(400, CodigoError.VALIDACION_FALLIDA.name(),
                "El parametro '" + ex.getName() + "' tiene un formato incorrecto.", request, List.of());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> cuerpoInvalido(HttpMessageNotReadableException ex,
                                                   HttpServletRequest request) {
        return respuesta(400, CodigoError.VALIDACION_FALLIDA.name(),
                "El cuerpo JSON de la solicitud es invalido o esta incompleto.", request, List.of());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> argumentoInvalido(IllegalArgumentException ex,
                                                      HttpServletRequest request) {
        return respuesta(400, CodigoError.VALIDACION_FALLIDA.name(), ex.getMessage(), request, List.of());
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> accesoDenegado(AccessDeniedException ex,
                                                   HttpServletRequest request) {
        return respuesta(403, CodigoError.ACCESO_DENEGADO.name(),
                "No tienes permisos suficientes para esta operacion.", request, List.of());
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiError> noAutenticado(AuthenticationException ex,
                                                  HttpServletRequest request) {
        return respuesta(401, CodigoError.TOKEN_INVALIDO.name(),
                "Debes iniciar sesion y enviar un token JWT valido.", request, List.of());
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ResponseEntity<ApiError> conflictoOptimista(ObjectOptimisticLockingFailureException ex,
                                                        HttpServletRequest request) {
        return respuesta(409, CodigoError.CONFLICTO_CONCURRENCIA.name(),
                "El recurso fue modificado por otra operacion. Recargalo e intentalo de nuevo.",
                request, List.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> integridad(DataIntegrityViolationException ex,
                                               HttpServletRequest request) {
        log.warn("Violacion de integridad en {}: {}", request.getRequestURI(), ex.getMostSpecificCause().getMessage());
        return respuesta(409, CodigoError.CONFLICTO_INTEGRIDAD.name(),
                "La operacion viola una restriccion de integridad de los datos.", request, List.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> errorGeneral(Exception ex, HttpServletRequest request) {
        log.error("Error inesperado en {}", request.getRequestURI(), ex);
        return respuesta(500, CodigoError.ERROR_INTERNO.name(),
                "Ocurrio un error interno al procesar la solicitud.", request, List.of());
    }

    private ResponseEntity<ApiError> respuesta(int estado, String codigo, String mensaje,
                                               HttpServletRequest request,
                                               List<ApiError.ErrorCampo> errores) {
        ApiError cuerpo = new ApiError(java.time.Instant.now(), estado, codigo, mensaje,
                request.getRequestURI(), errores);
        return ResponseEntity.status(estado).body(cuerpo);
    }

    private String mensajeDe(FieldError error) {
        return error.getDefaultMessage() == null ? "Valor invalido." : error.getDefaultMessage();
    }
}
