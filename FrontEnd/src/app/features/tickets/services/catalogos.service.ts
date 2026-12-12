/**
 * Servicio de catálogos de sólo lectura para la feature de tickets (E2-T1).
 *
 * El formulario de registro (HU-002) necesita las **categorías** y las
 * **prioridades**; el diálogo de cambio de estado (HU-006) necesita el
 * catálogo de **estados** para traducir el nombre del estado destino a su
 * identificador.
 *
 * Los endpoints CRUD completos (`POST`/`PUT`/`DELETE`) son de la pantalla de
 * administración de catálogos (HU-008, lote E3); aquí sólo se leen.
 */

import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import {
  BackendCategoriaDto,
  BackendEstadoDto,
  BackendPrioridadDto,
  mapCategoriaDto,
  mapEstadoDto,
  mapPrioridadDto,
} from '../../../core/http/backend-mappers';
import { Categoria, Estado, Prioridad } from '../../../shared/models/catalogo';

/**
 * Servicio de catálogos (HU-008, sólo lectura).
 *
 * Los tres listados son de consulta simple: admiten opcionalmente `soloActivos`.
 */
@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private readonly api = inject(ApiService);

  /** Catálogo de categorías (`GET /api/categorias`). */
  categorias(soloActivos?: boolean): Observable<Categoria[]> {
    return this.api
      .get<BackendCategoriaDto[]>('/categorias', { soloActivos })
      .pipe(map((items) => items.map(mapCategoriaDto)));
  }

  /** Catálogo de prioridades con su SLA (`GET /api/prioridades`). */
  prioridades(soloActivos?: boolean): Observable<Prioridad[]> {
    return this.api
      .get<BackendPrioridadDto[]>('/prioridades', { soloActivos })
      .pipe(map((items) => items.map(mapPrioridadDto)));
  }

  /** Catálogo de estados del ciclo de vida (`GET /api/estados`). */
  estados(soloActivos?: boolean): Observable<Estado[]> {
    return this.api
      .get<BackendEstadoDto[]>('/estados', { soloActivos })
      .pipe(map((items) => items.map(mapEstadoDto)));
  }
}
