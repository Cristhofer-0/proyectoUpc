/**
 * Indicadores del tablero de reportes (HU-009).
 *
 * Corresponden al cuerpo de `GET /api/reportes/indicadores`:
 * `{ totalTickets, porEstado[], porPrioridad[], porTecnico[],
 *   tiempoPromedioPrimeraRespuestaHoras, tiempoPromedioResolucionHoras,
 *   cumplimientoSlaPorcentaje, slaVencidoPorcentaje }`.
 */

import { EstadoTicket } from './ticket';

/**
 * Cantidad de tickets agrupados por estado.
 */
export interface ConteoPorEstado {
  /** Estado del que se cuenta. */
  estado: EstadoTicket;
  /** Número de tickets en ese estado. */
  total: number;
}

/**
 * Cantidad de tickets agrupados por prioridad.
 *
 * `prioridad` es el **nombre** de la prioridad tal como lo expone el backend
 * (por ejemplo, "Alta"), no su identificador, porque en el tablero se muestra
 * directamente como etiqueta del gráfico.
 */
export interface ConteoPorPrioridad {
  /** Nombre de la prioridad. */
  prioridad: string;
  /** Número de tickets con esa prioridad. */
  total: number;
}

/**
 * Cantidad de tickets agrupados por técnico responsable.
 *
 * `tecnico` es el **nombre** del técnico tal como lo expone el backend
 * (por ejemplo, "A. Pérez").
 */
export interface ConteoPorTecnico {
  /** Nombre del técnico. */
  tecnico: string;
  /** Número de tickets asignados a ese técnico. */
  total: number;
}

/**
 * Indicadores de gestión del área de soporte.
 *
 * Todos los porcentajes van de 0 a 100 y los tiempos en horas (con decimales).
 */
export interface Indicadores {
  /** Número total de tickets del período consultado. */
  totalTickets: number;
  /** Tickets agrupados por estado. */
  porEstado: ConteoPorEstado[];
  /** Tickets agrupados por prioridad. */
  porPrioridad: ConteoPorPrioridad[];
  /** Tickets agrupados por técnico responsable. */
  porTecnico: ConteoPorTecnico[];
  /** Tiempo promedio, en horas, desde la creación del ticket hasta la primera respuesta. */
  tiempoPromedioPrimeraRespuestaHoras: number;
  /** Tiempo promedio, en horas, desde la creación del ticket hasta su resolución. */
  tiempoPromedioResolucionHoras: number;
  /** Porcentaje (0-100) de tickets que se atendieron dentro del SLA comprometido. */
  cumplimientoSlaPorcentaje: number;
  /** Porcentaje (0-100) de tickets cuyo SLA venció sin resolverse. */
  slaVencidoPorcentaje: number;
}
