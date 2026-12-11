/**
 * Modelos de bitácora: la línea de tiempo auditable de un ticket (HU-007).
 *
 * Cada intervención sobre un ticket (asignación, cambio de estado, comentario
 * o reapertura) queda registrada con su autor, fecha y hora. Es la fuente de la
 * vista de historial del detalle del ticket.
 */

import { RolNombre } from './usuario';

/**
 * Tipo de intervención registrada en la bitácora.
 *
 * - `ASIGNACION`: el ticket se asignó (o reasignó) a un técnico.
 * - `CAMBIO_ESTADO`: el ticket pasó de un estado a otro.
 * - `COMENTARIO`: el técnico registró un avance o una aclaración.
 * - `REAPERTURA`: el solicitante reabrió un ticket resuelto o cerrado.
 */
export type TipoBitacora = 'ASIGNACION' | 'CAMBIO_ESTADO' | 'COMENTARIO' | 'REAPERTURA';

/**
 * Autor de una intervención en la bitácora (proyección de sólo lectura).
 */
export interface AutorBitacora {
  /** Identificador del usuario que registró la intervención. */
  id: string;
  /** Nombre del autor, listo para mostrar en la línea de tiempo. */
  nombre: string;
  /** Rol que tenía el autor al registrar la intervención. */
  rol?: RolNombre;
}

/** Imagen de evidencia adjunta a un avance de la bitácora (opcional). */
export interface ImagenBitacora {
  /** URL pública o Data URL (en modo simulado) de la imagen de evidencia. */
  url: string;
  /** Nombre original del archivo adjunto. */
  nombre: string;
}

/**
 * Entrada de la bitácora de un ticket.
 *
 * El backend devuelve esta estructura en `GET /api/tickets/{id}/bitacora` y en
 * `GET /api/tickets/{id}` (dentro de `bitacora[]`).
 */
export interface Bitacora {
  /** Identificador de la entrada. */
  id: string;
  /** Usuario que realizó la intervención. */
  autor: AutorBitacora;
  /**
   * Momento de la intervención.
   *
   * Cadena **ISO-8601** (por ejemplo, `2026-03-05T14:32:10Z`). Se mantiene
   * como `string` —y no como `Date`— para no introducir desfases de zona
   * horaria; el formateo a la zona del usuario se hace en la capa de vista.
   */
  fechaHora: string;
  /** Tipo de intervención (asignación, cambio de estado, comentario, reapertura). */
  tipo: TipoBitacora;
  /** Texto de la intervención. Puede estar vacío en las entradas automáticas. */
  comentario: string;
  /** Imagen opcional de evidencia adjunta al avance. */
  imagen?: ImagenBitacora;
}
