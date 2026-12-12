import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/api-response';

/**
 * Mensajes por defecto según el código HTTP, para cuando el backend no envía
 * un mensaje utilizable. Son textos pensados para el usuario final, nunca
 * técnico (ver §5.1.3 del enunciado).
 */
const DEFAULT_MESSAGES: Record<number, string> = {
  0: 'No hay conexión con el servidor. Verifica que el backend esté corriendo en el puerto 8080.',
  400: 'Revisa los datos ingresados e inténtalo de nuevo.',
  401: 'Tu sesión expiró. Inicia sesión nuevamente.',
  403: 'No tienes permisos para realizar esta operación.',
  404: 'El recurso solicitado no existe.',
  409: 'La operación infringe una regla de negocio.',
};

/**
 * Error de API tipado.
 *
 * Distingue el código HTTP y guarda los errores por campo que devuelve el
 * backend en los 400 de validación, para que el `ErrorInterceptor` y los
 * componentes puedan tratarlos de forma distinta según el código.
 */
export class ApiHttpError extends Error implements ApiError {
  /** Código HTTP de la respuesta fallida. */
  readonly status: number;

  /** Código de error de dominio estable devuelto por el backend (opcional). */
  readonly code?: string;

  /** Errores por campo (sólo en las respuestas 400 de validación). */
  readonly errors: Record<string, string>;

  constructor(status: number, message: string, errors: Record<string, string> = {}, code?: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

/**
 * Lee el cuerpo de error del backend, con formato
 * `{ timestamp?, status, code?, message, path?, errors? }`.
 *
 * Soporta `errors` tanto como arreglo `[{ campo, mensaje }]` (formato de
 * `GlobalExceptionHandler` en Spring Boot) como mapa `{ campo: mensaje }`.
 */
function readBackendError(body: unknown): {
  code?: string;
  message?: string;
  errors: Record<string, string>;
} {
  if (!body || typeof body !== 'object') {
    return { errors: {} };
  }

  const raw = body as { code?: unknown; message?: unknown; errors?: unknown };
  const errors: Record<string, string> = {};

  if (Array.isArray(raw.errors)) {
    for (const item of raw.errors) {
      if (item && typeof item === 'object') {
        const { campo, mensaje } = item as { campo?: unknown; mensaje?: unknown };
        if (typeof campo === 'string' && campo.length > 0 && mensaje !== undefined) {
          errors[campo] = typeof mensaje === 'string' ? mensaje : String(mensaje);
        }
      }
    }
  } else if (raw.errors && typeof raw.errors === 'object') {
    for (const [campo, valor] of Object.entries(raw.errors as Record<string, unknown>)) {
      errors[campo] = typeof valor === 'string' ? valor : String(valor);
    }
  }

  return {
    code: typeof raw.code === 'string' ? raw.code : undefined,
    message: typeof raw.message === 'string' ? raw.message : undefined,
    errors,
  };
}

/**
 * Normaliza cualquier error de la capa HTTP a un {@link ApiHttpError}.
 *
 * Reglas:
 * - Si el backend envía `message`, ese texto gana: es el mensaje de la regla
 *   de negocio (409) o el detalle del conflicto.
 * - Si no lo envía, se usa un texto por defecto según el código HTTP, siempre
 *   redactado para el usuario final.
 * - Los errores por campo del 400 se conservan en {@link ApiHttpError.errors}.
 */
export function toApiError(error: unknown): ApiHttpError {
  if (error instanceof ApiHttpError) {
    return error;
  }

  if (error instanceof HttpErrorResponse) {
    const { code, message, errors } = readBackendError(error.error);
    const fallback =
      error.status >= 500
        ? 'Ocurrió un error en el servidor. Inténtalo de nuevo en un momento.'
        : (DEFAULT_MESSAGES[error.status] ?? 'Ocurrió un error inesperado.');

    return new ApiHttpError(error.status, message ?? fallback, errors, code);
  }

  const fallback = error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
  return new ApiHttpError(0, fallback);
}
