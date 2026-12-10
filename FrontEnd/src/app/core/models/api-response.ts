/** Envoltorio estándar de las respuestas de la API. */
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

/** Error normalizado para mostrar en la UI. */
export interface ApiError {
  status: number;
  message: string;
}
