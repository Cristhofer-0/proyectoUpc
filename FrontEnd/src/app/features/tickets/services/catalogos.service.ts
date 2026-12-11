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
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import { Categoria, Estado, Prioridad } from '../../../shared/models/catalogo';

/**
 * Servicio de catálogos (HU-008, sólo lectura).
 *
 * Los tres listados son de consulta simple: no llevan filtros ni paginación.
 */
@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private readonly api = inject(ApiService);

  /** Catálogo de categorías (`GET /api/categorias`). */
  categorias(): Observable<Categoria[]> {
    return this.api.get<Categoria[]>('/categorias');
  }

  /** Catálogo de prioridades con su SLA (`GET /api/prioridades`). */
  prioridades(): Observable<Prioridad[]> {
    return this.api.get<Prioridad[]>('/prioridades');
  }

  /** Catálogo de estados del ciclo de vida (`GET /api/estados`). */
  estados(): Observable<Estado[]> {
    return this.api.get<Estado[]>('/estados');
  }
}
