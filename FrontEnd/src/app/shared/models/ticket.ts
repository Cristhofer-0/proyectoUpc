/**
 * Modelos del ticket: el agregado central del dominio SIGET.
 *
 * El ticket recorre el flujo de estados `Nuevo → En análisis → En atención →
 * En espera de terceros → Resuelto → Cerrado`, con `Reabierto` como salida de
 * la reapertura (HU-010). El **servidor** es la autoridad de las transiciones:
 * el frontend sólo deshabilita las opciones que el propio backend declara
 * inválidas en `transicionesPermitidas`.
 */

import { Bitacora } from './bitacora';
import { RolNombre, UsuarioResumen } from './usuario';

/**
 * Estados posibles de un ticket.
 *
 * Unión cerrada con los 7 estados del ciclo de vida definidos en el enunciado.
 * Se usa como tipo discriminante en lugar de `string` para que el compilador
 * detecte cualquier estado mal escrito.
 */
export type EstadoTicket =
  | 'Nuevo'
  | 'En análisis'
  | 'En atención'
  | 'En espera de terceros'
  | 'Resuelto'
  | 'Cerrado'
  | 'Reabierto';

/**
 * Categoría de un ticket tal y como viaja incrustada en la respuesta
 * (**proyección de sólo lectura**).
 *
 * Es una versión reducida de la entidad administrable `Categoria`
 * (`shared/models/catalogo.ts`): aquí sólo hacen falta el identificador y el
 * nombre para poder pintar el ticket sin llamadas adicionales.
 */
export interface CategoriaTicket {
  /** Identificador de la categoría. */
  id: string;
  /** Nombre de la categoría. */
  nombre: string;
}

/**
 * Prioridad de un ticket tal y como viaja incrustada en la respuesta
 * (**proyección de sólo lectura**).
 *
 * Reduce la entidad administrable `Prioridad` (`shared/models/catalogo.ts`).
 */
export interface PrioridadTicket {
  /** Identificador de la prioridad. */
  id: string;
  /** Nombre de la prioridad (por ejemplo, "Alta"). */
  nombre: string;
  /**
   * SLA de la prioridad en horas.
   *
   * Opcional: el backend puede omitirlo y dejar que el frontend lo tome del
   * catálogo de prioridades ya cargado.
   */
  slaHoras?: number;
}

/**
 * Regla de transición entre dos estados.
 *
 * Describe qué estados se pueden alcanzar desde otro y con qué restricciones.
 * La autoridad real de la regla está en el servidor; este tipo se usa para
 * describir la matriz de transiciones y para pintar de forma informativa las
 * transiciones disponibles en el diálogo de cambio de estado.
 */
export interface Transicion {
  /** Estado de origen de la transición. */
  estadoOrigen: EstadoTicket;
  /** Estado destino al que se puede llegar desde {@link estadoOrigen}. */
  estadoDestino: EstadoTicket;
  /** Rol autorizado a ejecutar la transición. */
  rolPermitido?: RolNombre;
  /** Si la transición exige registrar un comentario en la bitácora. */
  requiereComentario: boolean;
}

/**
 * Ticket completo (detalle).
 *
 * Es lo que devuelve `GET /api/tickets/{id}`: además de los datos del ticket,
 * incluye la bitácora y la lista de transiciones permitidas.
 */
export interface Ticket {
  /** Identificador único del ticket (UUID). */
  id: string;
  /** Código correlativo legible por el usuario, por ejemplo `TKT-0001`. */
  codigo: string;
  /** Título corto del problema planteado por el solicitante. */
  titulo: string;
  /** Descripción detallada de la incidencia. */
  descripcion: string;
  /** Estado actual del ticket. */
  estado: EstadoTicket;
  /**
   * Identificador del estado en el catálogo.
   *
   * Opcional: el backend puede devolver únicamente el nombre del estado.
   */
  estadoId?: string;
  /** Categoría del ticket (proyección de sólo lectura). */
  categoria: CategoriaTicket;
  /** Prioridad del ticket (proyección de sólo lectura). */
  prioridad: PrioridadTicket;
  /** Usuario que registró el ticket. */
  solicitante: UsuarioResumen;
  /** Técnico responsable; `null` mientras el ticket no esté asignado. */
  tecnico: UsuarioResumen | null;
  /** Fecha de asignación del técnico responsable (ISO-8601) o `null` si no está asignado. */
  fechaAsignacion: string | null;
  /** Fecha en que el ticket pasó a `Resuelto` (ISO-8601) o `null` si sigue abierto. */
  fechaResolucion: string | null;
  /** SLA comprometido, en horas, según la prioridad vigente. */
  slaHoras: number;
  /** `true` cuando el SLA se venció y el ticket sigue abierto. */
  slaVencido: boolean;
  /**
   * Horas que faltan para el vencimiento del SLA.
   *
   * `null` cuando el ticket ya está cerrado o el SLA ya venció (en ese caso el
   * valor relevante es {@link slaVencido}).
   */
  horasRestantesSla: number | null;
  /** Fecha de creación del ticket (ISO-8601). */
  creadoEn: string;
  /** Fecha de la última actualización del ticket (ISO-8601). */
  actualizadoEn: string;
  /**
   * Línea de tiempo de intervenciones del ticket.
   *
   * Opcional: sólo viene en el detalle (`GET /api/tickets/{id}`), no en el
   * listado.
   */
  bitacora?: Bitacora[];
  /**
   * Estados destino permitidos desde el estado actual.
   *
   * Opcional: el backend la calcula según las reglas de transición y el rol
   * del usuario. La UI la usa para deshabilitar las opciones no válidas.
   */
  transicionesPermitidas?: EstadoTicket[];
}

/**
 * Fila del listado paginado de tickets (`GET /api/tickets`).
 *
 * Versión reducida de {@link Ticket} con los campos que pinta la tabla:
 * código, título, estado, prioridad, técnico, SLA y fecha.
 */
export interface TicketResumen {
  /** Identificador único del ticket. */
  id: string;
  /** Código correlativo legible por el usuario. */
  codigo: string;
  /** Título corto del problema planteado por el solicitante. */
  titulo: string;
  /** Estado actual del ticket. */
  estado: EstadoTicket;
  /** Prioridad del ticket (proyección de sólo lectura). */
  prioridad: PrioridadTicket;
  /** Técnico responsable; `null` mientras el ticket no esté asignado. */
  tecnico: UsuarioResumen | null;
  /** Usuario que registró el ticket. */
  solicitante: UsuarioResumen;
  /** SLA comprometido, en horas, según la prioridad vigente. */
  slaHoras: number;
  /** `true` cuando el SLA se venció y el ticket sigue abierto. */
  slaVencido: boolean;
  /** Fecha de creación del ticket (ISO-8601). */
  creadoEn: string;
  /** Fecha de la última actualización del ticket (ISO-8601). */
  actualizadoEn: string;
}

/**
 * Respuesta mínima de la creación de un ticket (`POST /api/tickets`).
 *
 * El backend devuelve sólo lo necesario para identificar el ticket recién
 * registrado y avisar al usuario.
 */
export interface TicketCreado {
  /** Identificador único del ticket. */
  id: string;
  /** Código correlativo asignado al ticket. */
  codigo: string;
  /** Estado inicial del ticket (normalmente `Nuevo`). */
  estado: EstadoTicket;
}
