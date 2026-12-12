/**
 * Envoltorio estándar de las respuestas de la API.
 *
 * El backend responde con `{ "data": ..., "message": ... }` (ver §3.5 del
 * plan). `ApiService` desenvuelve `data` y devuelve el payload al consumidor;
 * `message` queda disponible para el que necesite la confirmación del backend.
 */
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

/** Error normalizado para mostrar en la UI. */
export interface ApiError {
  status: number;
  code?: string;
  message: string;
  /**
   * Errores por campo, presentes en las respuestas 400 de validación.
   *
   * La clave es el nombre del campo del formulario y el valor el mensaje que
   * se muestra junto a él.
   */
  errors?: Record<string, string>;
}
