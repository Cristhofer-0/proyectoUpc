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
 * Datos de alta y edición de una **categoría** (HU-008).
 */
export interface CategoriaDatos {
  /** Nombre de la categoría. */
  nombre: string;
  /** Descripción opcional del alcance de la categoría. */
  descripcion?: string;
  /** Si la categoría está activa. */
  activo: boolean;
}

/**
 * Datos de alta y edición de una **prioridad** (HU-008).
 *
 * `slaHoras` se traduce a `tiempoResolucionMin` y `tiempoRespuestaMin` antes de
 * enviarse al backend (`PrioridadRequest`).
 */
export interface PrioridadDatos {
  /** Nombre de la prioridad. */
  nombre: string;
  /** Descripción opcional de la prioridad. */
  descripcion?: string;
  /** Si la prioridad está activa. */
  activo: boolean;
  /** SLA de la prioridad, en horas. */
  slaHoras: number;
  /** Nivel numérico de prioridad (opcional). */
  nivel?: number;
  /** Tiempo máximo de primera respuesta en minutos (opcional). */
  tiempoRespuestaMin?: number;
  /** Tiempo máximo de resolución en minutos (opcional). */
  tiempoResolucionMin?: number;
}

/**
 * Datos de alta y edición de un **estado** (HU-008).
 */
export interface EstadoDatos {
  /** Nombre del estado. */
  nombre: string;
  /** Descripción opcional del significado del estado. */
  descripcion?: string;
  /** Color hexadecimal opcional para mostrar en la interfaz. */
  color?: string;
  /** Si el estado está activo. */
  activo: boolean;
  /** Posición del estado dentro del flujo (1, 2, 3…). */
  orden: number;
  /** Si el estado es final (sólo informativo en UI; no se envía en `EstadoRequest`). */
  esFinal?: boolean;
}

/**
 * Servicio de los **catálogos administrables** (HU-008, E3-T1).
 *
 * Consume los endpoints reales de `CategoriaController`, `PrioridadController`
 * y `EstadoController` (`/api/categorias`, `/api/prioridades`, `/api/estados`).
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiService);

  /* --- Categorías ------------------------------------------------------- */

  /** Lista el catálogo de categorías (`GET /api/categorias`). */
  listarCategorias(soloActivos?: boolean): Observable<Categoria[]> {
    return this.api
      .get<BackendCategoriaDto[]>('/categorias', { soloActivos })
      .pipe(map((items) => items.map(mapCategoriaDto)));
  }

  /** Obtiene una categoría (`GET /api/categorias/{id}`). */
  obtenerCategoria(id: string): Observable<Categoria> {
    return this.api
      .get<BackendCategoriaDto>(`/categorias/${id}`)
      .pipe(map(mapCategoriaDto));
  }

  /** Crea una categoría nueva (`POST /api/categorias`). */
  crearCategoria(datos: CategoriaDatos): Observable<Categoria> {
    const body = this.toCategoriaBody(datos);
    return this.api
      .post<BackendCategoriaDto, typeof body>('/categorias', body)
      .pipe(map(mapCategoriaDto));
  }

  /** Actualiza una categoría (`PUT /api/categorias/{id}`). */
  actualizarCategoria(id: string, datos: Partial<CategoriaDatos>): Observable<Categoria> {
    const body = this.toCategoriaBody(datos);
    return this.api
      .put<BackendCategoriaDto, typeof body>(`/categorias/${id}`, body)
      .pipe(map(mapCategoriaDto));
  }

  /** Da de baja lógica una categoría (`DELETE /api/categorias/{id}`). */
  desactivarCategoria(id: string): Observable<void> {
    return this.api.delete<void>(`/categorias/${id}`);
  }

  /* --- Prioridades ------------------------------------------------------ */

  /** Lista el catálogo de prioridades (`GET /api/prioridades`). */
  listarPrioridades(soloActivos?: boolean): Observable<Prioridad[]> {
    return this.api
      .get<BackendPrioridadDto[]>('/prioridades', { soloActivos })
      .pipe(map((items) => items.map(mapPrioridadDto)));
  }

  /** Obtiene una prioridad (`GET /api/prioridades/{id}`). */
  obtenerPrioridad(id: string): Observable<Prioridad> {
    return this.api
      .get<BackendPrioridadDto>(`/prioridades/${id}`)
      .pipe(map(mapPrioridadDto));
  }

  /** Crea una prioridad nueva (`POST /api/prioridades`). */
  crearPrioridad(datos: PrioridadDatos): Observable<Prioridad> {
    const body = this.toPrioridadBody(datos);
    return this.api
      .post<BackendPrioridadDto, typeof body>('/prioridades', body)
      .pipe(map(mapPrioridadDto));
  }

  /** Actualiza una prioridad (`PUT /api/prioridades/{id}`). */
  actualizarPrioridad(id: string, datos: Partial<PrioridadDatos>): Observable<Prioridad> {
    const body = this.toPrioridadBody(datos);
    return this.api
      .put<BackendPrioridadDto, typeof body>(`/prioridades/${id}`, body)
      .pipe(map(mapPrioridadDto));
  }

  /** Da de baja lógica una prioridad (`DELETE /api/prioridades/{id}`). */
  desactivarPrioridad(id: string): Observable<void> {
    return this.api.delete<void>(`/prioridades/${id}`);
  }

  /* --- Estados ---------------------------------------------------------- */

  /** Lista el catálogo de estados (`GET /api/estados`). */
  listarEstados(soloActivos?: boolean): Observable<Estado[]> {
    return this.api
      .get<BackendEstadoDto[]>('/estados', { soloActivos })
      .pipe(map((items) => items.map(mapEstadoDto)));
  }

  /** Obtiene un estado (`GET /api/estados/{id}`). */
  obtenerEstado(id: string): Observable<Estado> {
    return this.api
      .get<BackendEstadoDto>(`/estados/${id}`)
      .pipe(map(mapEstadoDto));
  }

  /** Crea un estado nuevo (`POST /api/estados`). */
  crearEstado(datos: EstadoDatos): Observable<Estado> {
    const body = this.toEstadoBody(datos);
    return this.api
      .post<BackendEstadoDto, typeof body>('/estados', body)
      .pipe(map(mapEstadoDto));
  }

  /** Actualiza un estado (`PUT /api/estados/{id}`). */
  actualizarEstado(id: string, datos: Partial<EstadoDatos>): Observable<Estado> {
    const body = this.toEstadoBody(datos);
    return this.api
      .put<BackendEstadoDto, typeof body>(`/estados/${id}`, body)
      .pipe(map(mapEstadoDto));
  }

  /** Da de baja lógica un estado (`DELETE /api/estados/{id}`). */
  desactivarEstado(id: string): Observable<void> {
    return this.api.delete<void>(`/estados/${id}`);
  }

  /* --- Serialización estricta para Jackson (fail-on-unknown-properties) -- */

  private toCategoriaBody(datos: Partial<CategoriaDatos>): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    if (datos.nombre !== undefined) body['nombre'] = datos.nombre;
    if (datos.descripcion !== undefined) body['descripcion'] = datos.descripcion;
    if (datos.activo !== undefined) body['activo'] = datos.activo;
    return body;
  }

  private toPrioridadBody(datos: Partial<PrioridadDatos>): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    if (datos.nombre !== undefined) body['nombre'] = datos.nombre;
    if (datos.nivel !== undefined) {
      body['nivel'] = datos.nivel;
    } else if (datos.slaHoras !== undefined) {
      body['nivel'] = 1;
    }

    const resolucionMin =
      datos.tiempoResolucionMin ??
      (datos.slaHoras !== undefined ? Math.round(datos.slaHoras * 60) : undefined);
    if (resolucionMin !== undefined) {
      body['tiempoResolucionMin'] = resolucionMin;
      body['tiempoRespuestaMin'] =
        datos.tiempoRespuestaMin ?? Math.max(15, Math.round(resolucionMin / 8));
    } else if (datos.tiempoRespuestaMin !== undefined) {
      body['tiempoRespuestaMin'] = datos.tiempoRespuestaMin;
    }

    if (datos.descripcion !== undefined) body['descripcion'] = datos.descripcion;
    if (datos.activo !== undefined) body['activo'] = datos.activo;
    return body;
  }

  private toEstadoBody(datos: Partial<EstadoDatos>): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    if (datos.nombre !== undefined) body['nombre'] = datos.nombre;
    if (datos.descripcion !== undefined) body['descripcion'] = datos.descripcion;
    if (datos.color !== undefined) body['color'] = datos.color;
    if (datos.orden !== undefined) body['orden'] = datos.orden;
    if (datos.activo !== undefined) body['activo'] = datos.activo;
    return body;
  }
}
