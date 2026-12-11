/**
 * Modelos de paginación y ordenamiento de listados (HU-012).
 *
 * El backend pagina en el servidor: el frontend nunca trae el conjunto
 * completo, sino una página con sus metadatos.
 */

/**
 * Dirección del ordenamiento.
 *
 * En minúsculas porque es el formato que espera el parámetro `sort` de Spring
 * Data (`sort=fechaCreacion,desc`).
 */
export type DireccionOrden = 'asc' | 'desc';

/**
 * Criterio de ordenamiento de una columna.
 */
export interface Ordenamiento {
  /** Nombre del campo por el que se ordena (por ejemplo, `creadoEn`). */
  campo: string;
  /** Sentido del ordenamiento. */
  direccion: DireccionOrden;
}

/**
 * Parámetros de paginación que viajan en la query de los listados.
 */
export interface ParametrosPaginacion {
  /** Número de página, empezando en 0. */
  page: number;
  /** Cantidad de elementos por página. */
  size: number;
  /** Criterio de ordenamiento; si no se envía, el backend usa su orden por defecto. */
  sort?: Ordenamiento;
}

/**
 * Página de resultados que devuelve el backend en los listados paginados.
 *
 * `content` es genérico para poder reutilizar la misma forma con tickets,
 * usuarios o cualquier otro recurso paginado.
 */
export interface Pagina<T> {
  /** Elementos de la página actual. */
  content: T[];
  /** Número de la página actual, empezando en 0. */
  page: number;
  /** Cantidad de elementos por página. */
  size: number;
  /** Número total de elementos que cumplen los filtros aplicados. */
  total: number;
  /** Número total de páginas disponibles. */
  totalPages: number;
}
