import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import { Categoria, Estado, Prioridad } from '../../../shared/models/catalogo';

/**
 * Datos de alta y edición de una **categoría** (HU-008).
 *
 * El mismo tipo sirve para el alta (`POST`) y para la edición (`PUT`): en la
 * edición sólo se envía lo que cambia.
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
 * `slaHoras` es el plazo comprometido con el solicitante (CP-010).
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
}

/**
 * Datos de alta y edición de un **estado** (HU-008).
 *
 * `orden` sitúa el estado en el flujo y `esFinal` indica que no admite
 * transiciones de salida (salvo la reapertura).
 */
export interface EstadoDatos {
  /** Nombre del estado. */
  nombre: string;
  /** Descripción opcional del significado del estado. */
  descripcion?: string;
  /** Si el estado está activo. */
  activo: boolean;
  /** Posición del estado dentro del flujo (1, 2, 3…). */
  orden: number;
  /** Si el estado es final. */
  esFinal: boolean;
}

/**
 * Servicio de los **catálogos administrables** (HU-008, E3-T1).
 *
 * Habla con la API por HTTP normal (`/api/categorias`, `/api/prioridades` y
 * `/api/estados`): no conoce el backend simulado, que es sólo un sustituto
 * de desarrollo. El caché es **siempre** el del servidor: tras crear o
 * desactivar un elemento se vuelve a pedir el catálogo completo, de modo que
 * el formulario de registro de tickets ve la categoría nueva (CP-018).
 *
 * ## Desactivación, no borrado
 *
 * El enunciado pide **desactivar** los elementos del catálogo y no borrarlos:
 * los tickets históricos guardan su categoría y su prioridad, así que
 * borrarlos rompería el histórico. Por eso la única operación de "borrado"
 * es {@link CatalogService.actualizarCategoria} (y sus equivalentes) con
 * `activo: false`.
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiService);

  /* --- Categorías ------------------------------------------------------- */

  /** Lista el catálogo de categorías. */
  listarCategorias(): Observable<Categoria[]> {
    return this.api.get<Categoria[]>('/categorias');
  }

  /** Crea una categoría nueva. */
  crearCategoria(datos: CategoriaDatos): Observable<Categoria> {
    return this.api.post<Categoria, CategoriaDatos>('/categorias', datos);
  }

  /** Actualiza una categoría (editar o activar/desactivar). */
  actualizarCategoria(id: string, datos: Partial<CategoriaDatos>): Observable<Categoria> {
    return this.api.put<Categoria, Partial<CategoriaDatos>>(`/categorias/${id}`, datos);
  }

  /* --- Prioridades ------------------------------------------------------ */

  /** Lista el catálogo de prioridades. */
  listarPrioridades(): Observable<Prioridad[]> {
    return this.api.get<Prioridad[]>('/prioridades');
  }

  /** Crea una prioridad nueva. */
  crearPrioridad(datos: PrioridadDatos): Observable<Prioridad> {
    return this.api.post<Prioridad, PrioridadDatos>('/prioridades', datos);
  }

  /** Actualiza una prioridad (editar o activar/desactivar). */
  actualizarPrioridad(id: string, datos: Partial<PrioridadDatos>): Observable<Prioridad> {
    return this.api.put<Prioridad, Partial<PrioridadDatos>>(`/prioridades/${id}`, datos);
  }

  /* --- Estados ---------------------------------------------------------- */

  /** Lista el catálogo de estados. */
  listarEstados(): Observable<Estado[]> {
    return this.api.get<Estado[]>('/estados');
  }

  /** Crea un estado nuevo. */
  crearEstado(datos: EstadoDatos): Observable<Estado> {
    return this.api.post<Estado, EstadoDatos>('/estados', datos);
  }

  /** Actualiza un estado (editar o activar/desactivar). */
  actualizarEstado(id: string, datos: Partial<EstadoDatos>): Observable<Estado> {
    return this.api.put<Estado, Partial<EstadoDatos>>(`/estados/${id}`, datos);
  }
}
