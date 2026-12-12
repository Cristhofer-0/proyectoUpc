/**
 * Servicio de tickets (E2-T1).
 *
 * Es la **única** puerta de entrada a los endpoints de tickets del backend:
 * `features/tickets/**` nunca habla con `HttpClient` directamente, siempre a
 * través de `ApiService` (`core/http/api-service.ts`), que desenvuelve el
 * sobre `{ data, message }` y normaliza los errores a `ApiHttpError`.
 *
 * ## Filtros, paginación y ordenamiento (HU-003 / HU-012)
 *
 * Los criterios de búsqueda viajan como **query params**, y `ApiService`
 * hace el trabajo pesado:
 *
 * - Los valores vacíos (`undefined`, `null`, `''`) **se omiten**: no se envía
 *   `estado=` vacío al servidor.
 * - La paginación se manda como `page` (empezando en 0) y `size`.
 * - El ordenamiento se manda con el formato de Spring Data: `campo,direccion`
 *   (por ejemplo `creadoEn,desc`).
 *
 * Los tres criterios **se combinan en una sola consulta**: cambiar un filtro,
 * la página o el orden vuelve a pedir la lista completa de resultados con
 * todos los criterios aplicados (CP-014 / PM-07).
 */

import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import {
  BackendPaginaResultado,
  BackendTicketDetalleDto,
  BackendTicketResumenDto,
  estadoCodigoALabel,
  estadoLabelACodigo,
  mapPaginaResultado,
  mapTicketCreadoDto,
  mapTicketDetalleDto,
  mapTicketResumenDto,
} from '../../../core/http/backend-mappers';
import { FiltrosTicket } from '../../../shared/models/filtros';
import { Pagina } from '../../../shared/models/paginacion';
import { EstadoTicket, Ticket, TicketCreado, TicketResumen } from '../../../shared/models/ticket';

/**
 * Cuerpo del alta de un ticket (HU-002).
 *
 * Los nombres de los campos coinciden con los que acepta
 * `POST /api/tickets` y con los que devuelve el backend en los errores de
 * validación (400), de modo que el formulario pueda pintar el error junto al
 * campo correspondiente sin traducción.
 */
export interface TicketRegistro {
  /** Título corto del problema (obligatorio). */
  titulo: string;
  /** Descripción detallada de la incidencia (obligatoria). */
  descripcion: string;
  /** Identificador de la categoría del catálogo. */
  categoriaId: string;
  /** Identificador de la prioridad del catálogo. */
  prioridadId: string;
}

/**
 * Cuerpo del cambio de estado (HU-006).
 *
 * El backend es la autoridad de las transiciones: si el estado destino no
 * está en la matriz, responde **409** y el mensaje explica la regla
 * incumplida (CP-001 / CP-015).
 */
export interface CambioEstadoRequest {
  /**
   * Código o etiqueta del estado destino (ej. `EN_ANALISIS` o `En análisis`).
   */
  estado?: string;
  /** Alias heredado aceptado por los diálogos existentes. */
  estadoId?: string;
  /** Comentario opcional que se anexa a la bitácora del ticket. */
  comentario?: string;
}

/**
 * Servicio de tickets del ciclo de vida (HU-002 a HU-007, HU-010 y HU-012).
 *
 * Todos los métodos devuelven `Observable<T>` con el payload ya desenvuelto
 * del sobre `{ data, message }`; los errores llegan normalizados como
 * `ApiHttpError` (código HTTP, mensaje y errores por campo).
 */
@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly api = inject(ApiService);

  /**
   * Listado paginado de tickets con filtros y ordenamiento (HU-003 / HU-012).
   *
   * @param filtros Criterios de búsqueda, paginación y ordenamiento.
   * @returns La página de tickets que devuelve el servidor.
   */
  listar(filtros: FiltrosTicket = {}): Observable<Pagina<TicketResumen>> {
    return this.api
      .get<BackendPaginaResultado<BackendTicketResumenDto>>('/tickets', {
        estado: filtros.estado ? estadoLabelACodigo(filtros.estado) : undefined,
        prioridadId: filtros.prioridad,
        categoriaId: filtros.categoriaId,
        tecnicoId: filtros.tecnicoId,
        desde: filtros.desde,
        hasta: filtros.hasta,
        q: filtros.q,
        sinAsignar: filtros.sinAsignar,
        vencido: filtros.vencido,
        page: filtros.page ?? 0,
        size: Math.min(filtros.size ?? 10, 100),
        sort: filtros.sort ? `${filtros.sort.campo},${filtros.sort.direccion}` : undefined,
      })
      .pipe(map((pagina) => mapPaginaResultado(pagina, mapTicketResumenDto)));
  }

  /**
   * Detalle de un ticket (HU-004).
   *
   * El detalle incluye la bitácora y la lista de transiciones permitidas,
   * que el backend calcula según el rol del usuario.
   *
   * @param id Identificador del ticket.
   */
  detalle(id: string): Observable<Ticket> {
    return this.api
      .get<BackendTicketDetalleDto>(`/tickets/${id}`)
      .pipe(map(mapTicketDetalleDto));
  }

  /**
   * Registra un ticket nuevo (HU-002).
   *
   * @param registro Datos del ticket (sólo el rol Solicitante puede crearlos).
   */
  crear(registro: TicketRegistro): Observable<TicketCreado> {
    const body = {
      titulo: registro.titulo,
      descripcion: registro.descripcion,
      categoriaId: Number(registro.categoriaId),
      prioridadId: Number(registro.prioridadId),
    };
    return this.api
      .post<BackendTicketDetalleDto, typeof body>('/tickets', body)
      .pipe(map(mapTicketCreadoDto));
  }

  /**
   * Asigna un técnico a un ticket (HU-005).
   *
   * El backend registra la asignación en la bitácora y devuelve el ticket
   * actualizado.
   *
   * @param id Identificador del ticket.
   * @param tecnicoId Identificador del técnico responsable.
   */
  asignar(id: string, tecnicoId: string): Observable<Ticket> {
    return this.api
      .put<BackendTicketDetalleDto, { tecnicoId: number }>(`/tickets/${id}/asignacion`, {
        tecnicoId: Number(tecnicoId),
      })
      .pipe(map(mapTicketDetalleDto));
  }

  /**
   * Cambia el estado de un ticket (HU-006).
   *
   * Si la transición no está permitida, el servidor responde **409** con el
   * mensaje de la regla incumplida y el estado del ticket **no** cambia.
   *
   * @param id Identificador del ticket.
   * @param cambio Estado destino y comentario opcional.
   */
  cambiarEstado(id: string, cambio: CambioEstadoRequest): Observable<Ticket> {
    const body: { estado: string; comentario?: string } = {
      estado: estadoLabelACodigo(cambio.estado ?? cambio.estadoId ?? ''),
      ...(cambio.comentario ? { comentario: cambio.comentario } : {}),
    };
    return this.api
      .patch<BackendTicketDetalleDto, typeof body>(`/tickets/${id}/estado`, body)
      .pipe(map(mapTicketDetalleDto));
  }

  /**
   * Consulta las transiciones permitidas desde el estado actual (`GET /api/tickets/{id}/transiciones`).
   *
   * @param id Identificador del ticket.
   */
  transiciones(id: string): Observable<EstadoTicket[]> {
    return this.api
      .get<string[]>(`/tickets/${id}/transiciones`)
      .pipe(map((codigos) => codigos.map((codigo) => estadoCodigoALabel(codigo))));
  }

  /**
   * Reabre un ticket resuelto o cerrado (HU-010).
   *
   * El servidor responde **409** si el ticket no está en un estado
   * reabrible o si el solicitante no es el dueño del ticket.
   *
   * @param id Identificador del ticket.
   * @param motivo Justificación de la reapertura (obligatoria).
   */
  reabrir(id: string, motivo: string): Observable<Ticket> {
    return this.api
      .post<BackendTicketDetalleDto, { motivo: string }>(`/tickets/${id}/reapertura`, { motivo })
      .pipe(map(mapTicketDetalleDto));
  }
}
