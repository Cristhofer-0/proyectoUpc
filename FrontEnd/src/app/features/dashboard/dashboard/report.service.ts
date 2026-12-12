import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import {
  BackendIndicadoresDto,
  BackendPaginaResultado,
  BackendTicketResumenDto,
  mapIndicadoresDto,
  mapTicketResumenDto,
} from '../../../core/http/backend-mappers';
import { Indicadores } from '../../../shared/models/indicadores';
import { TicketResumen } from '../../../shared/models/ticket';
import { RangoFechas } from '../../../shared/ui/date-range-filter/date-range-filter';

export type { RangoFechas };

/**
 * Tickets creados en un mes (evolución mensual del tablero).
 */
export interface PuntoMensual {
  /** Periodo en formato `YYYY-MM`. */
  periodo: string;
  /** Etiqueta legible del periodo (por ejemplo, "dic 26"). */
  etiqueta: string;
  /** Tickets creados en ese mes. */
  total: number;
}

/** Nombres cortos de los meses, en español. */
const MESES: readonly string[] = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

/**
 * Tamaño de página que se pide al backend para reconstruir la evolución
 * mensual.
 *
 * El contrato actual **no** expone una serie mensual en el payload de
 * indicadores, así que la línea del tablero se reconstruye a partir del
 * listado de tickets. Con un backend real este tamaño debería ser la
 * paginación completa del rango (o un endpoint `porMes` dedicado).
 */
const TAMANO_EVOLUCION = 100;

/**
 * Servicio del **tablero de indicadores** (HU-009, E4).
 *
 * Dos recursos:
 *
 * - `GET /api/reportes/indicadores`: los 8 indicadores que pintan las
 *   tarjetas de KPI y los tres gráficos de reparto.
 * - `GET /api/tickets`: se usa **sólo** para reconstruir la evolución
 *   mensual, porque el contrato de indicadores no incluye la serie mensual.
 *
 * Las dos peticiones viajan **siempre** con el mismo rango de fechas, de
 * modo que las tarjetas y los gráficos hablen del mismo período (E4-T3).
 */
@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly api = inject(ApiService);

  /**
   * Consulta los indicadores del período indicado.
   *
   * @param rango Rango de fechas (`desde` / `hasta`).
   */
  obtenerIndicadores(rango: RangoFechas): Observable<Indicadores> {
    return this.api
      .get<BackendIndicadoresDto>('/reportes/indicadores', {
        desde: rango.desde,
        hasta: rango.hasta,
      })
      .pipe(map(mapIndicadoresDto));
  }

  /**
   * Reconstruye la **evolución mensual** de tickets creados.
   *
   * @param rango Rango de fechas (`desde` / `hasta`).
   */
  obtenerEvolucionMensual(rango: RangoFechas): Observable<PuntoMensual[]> {
    return this.api
      .get<BackendPaginaResultado<BackendTicketResumenDto>>('/tickets', {
        desde: rango.desde,
        hasta: rango.hasta,
        page: 0,
        size: TAMANO_EVOLUCION,
        sort: 'creadoEn,asc',
      })
      .pipe(map((pagina) => agruparPorMes((pagina.content ?? []).map(mapTicketResumenDto))));
  }
}

/**
 * Agrupa una lista de tickets por el mes de su fecha de creación.
 *
 * @param tickets Tickets del período.
 */
export function agruparPorMes(tickets: readonly TicketResumen[]): PuntoMensual[] {
  const conteo = new Map<string, number>();

  for (const ticket of tickets) {
    const periodo = ticket.creadoEn.slice(0, 7);
    conteo.set(periodo, (conteo.get(periodo) ?? 0) + 1);
  }

  return [...conteo.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([periodo, total]) => ({ periodo, etiqueta: etiquetaMes(periodo), total }));
}

/**
 * Etiqueta legible de un periodo `YYYY-MM` (por ejemplo, "dic 26").
 *
 * @param periodo Periodo en formato `YYYY-MM`.
 */
export function etiquetaMes(periodo: string): string {
  const [anio, mes] = periodo.split('-');
  const indice = Number(mes) - 1;
  const nombre = MESES[indice] ?? mes;

  return `${nombre} ${anio.slice(-2)}`;
}
