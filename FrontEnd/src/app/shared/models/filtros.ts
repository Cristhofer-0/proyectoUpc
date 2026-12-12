/**
 * Filtros del listado de tickets (HU-003 y HU-012).
 *
 * Corresponden a los query params que acepta `GET /api/tickets`:
 * `estado`, `prioridad`, `tecnicoId`, `desde`, `hasta`, `page`, `size` y `sort`.
 */

import { Ordenamiento } from './paginacion';
import { EstadoTicket } from './ticket';

/**
 * Criterios de filtrado, ordenamiento y paginación del listado de tickets.
 *
 * Todos los campos son opcionales: un filtro vacío significa "sin restricción"
 * y el backend devuelve el listado completo del rol. La vista combina los
 * filtros con la paginación y el ordenamiento en una sola consulta.
 */
export interface FiltrosTicket {
  /** Filtra por estado del ticket. */
  estado?: EstadoTicket;
  /** Filtra por identificador de la prioridad del catálogo. */
  prioridad?: string;
  /** Filtra por identificador de la categoría del catálogo. */
  categoriaId?: string;
  /** Filtra por identificador del técnico responsable. */
  tecnicoId?: string;
  /** Texto libre para buscar por código o título. */
  q?: string;
  /** Filtra tickets sin técnico asignado. */
  sinAsignar?: boolean;
  /** Filtra tickets con SLA vencido. */
  vencido?: boolean;
  /**
   * Fecha inicial del rango de búsqueda (ISO-8601, `YYYY-MM-DD`).
   *
   * Se compara contra la fecha de creación del ticket, inclusiva.
   */
  desde?: string;
  /**
   * Fecha final del rango de búsqueda (ISO-8601, `YYYY-MM-DD`).
   *
   * Se compara contra la fecha de creación del ticket, inclusiva.
   */
  hasta?: string;
  /** Número de página, empezando en 0. */
  page?: number;
  /** Cantidad de elementos por página. */
  size?: number;
  /** Criterio de ordenamiento aplicado a la tabla. */
  sort?: Ordenamiento;
}
