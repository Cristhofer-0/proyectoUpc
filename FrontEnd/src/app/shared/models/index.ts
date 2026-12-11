/**
 * Barril de los modelos de dominio de SIGET.
 *
 * Permite importar con una sola línea:
 *
 * ```ts
 * import { Ticket, Pagina, FiltrosTicket } from '../shared/models';
 * ```
 *
 * Todos los símbolos exportados son **tipos**, por eso se re-exportan con
 * `export type` (obligatorio con `isolatedModules` activado en el proyecto).
 *
 * Nota de nomenclatura: `Categoria`, `Prioridad` y `Estado` son las entidades
 * **administrables** del catálogo (`catalogo.ts`). Las proyecciones de sólo
 * lectura que viajan dentro de un ticket son `CategoriaTicket` y
 * `PrioridadTicket` (`ticket.ts`), y el estado como valor del flujo es
 * `EstadoTicket` (`ticket.ts`).
 */

export type { AutorBitacora, Bitacora, TipoBitacora } from './bitacora';
export type { Categoria, Estado, Prioridad } from './catalogo';
export type { FiltrosTicket } from './filtros';
export type {
  ConteoPorEstado,
  ConteoPorPrioridad,
  ConteoPorTecnico,
  Indicadores,
} from './indicadores';
export type { DireccionOrden, Ordenamiento, Pagina, ParametrosPaginacion } from './paginacion';
export type {
  CategoriaTicket,
  EstadoTicket,
  PrioridadTicket,
  Ticket,
  TicketCreado,
  TicketResumen,
  Transicion,
} from './ticket';
export type { Rol, RolNombre, Usuario, UsuarioResumen } from './usuario';
