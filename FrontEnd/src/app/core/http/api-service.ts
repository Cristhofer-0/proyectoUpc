import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { ApiResponse } from '../models/api-response';
import { toApiError } from './api-error';

/**
 * Valor admitido en un parámetro de consulta.
 *
 * Un array genera un parámetro **repetido** (`?estado=Abierto&estado=Cerrado`).
 */
export type ApiQueryValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly (string | number | boolean)[];

/** Parámetros de consulta de una petición. */
export type ApiQueryParams = Record<string, ApiQueryValue>;

/** Opciones de una petición a la API. */
export interface ApiRequestOptions {
  /** Verbo HTTP. Por defecto, `GET`. */
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Cuerpo de la petición. */
  body?: unknown;
  /** Parámetros de consulta. */
  params?: ApiQueryParams;
}

/**
 * Envoltura de `HttpClient`: antepone la URL base de la API a cada ruta,
 * desenvuelve el sobre `{ data, message }` y normaliza los errores.
 *
 * Los verbos (`get`, `post`, `put`, `patch`, `delete`) devuelven **el
 * payload** (`T`), que es lo que consume la mayoría de las pantallas. Quien
 * necesite además el mensaje del backend (confirmaciones, avisos) usa
 * {@link ApiService.request}, que devuelve el sobre completo.
 *
 * Los errores nunca llegan como `HttpErrorResponse`: se normalizan a
 * {@link ApiHttpError} (código HTTP, mensaje y errores por campo).
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  /** GET con parámetros de consulta opcionales. */
  get<T>(path: string, params?: ApiQueryParams): Observable<T> {
    return this.request<T>(path, { method: 'GET', params }).pipe(map((res) => res.data));
  }

  /** POST con cuerpo. */
  post<T, B>(path: string, body: B): Observable<T> {
    return this.request<T>(path, { method: 'POST', body }).pipe(map((res) => res.data));
  }

  /** PUT con cuerpo (asignaciones, actualizaciones completas). */
  put<T, B>(path: string, body: B): Observable<T> {
    return this.request<T>(path, { method: 'PUT', body }).pipe(map((res) => res.data));
  }

  /** PATCH con cuerpo (cambios parciales, como el cambio de estado). */
  patch<T, B>(path: string, body: B): Observable<T> {
    return this.request<T>(path, { method: 'PATCH', body }).pipe(map((res) => res.data));
  }

  /** DELETE con parámetros de consulta opcionales. */
  delete<T>(path: string, params?: ApiQueryParams): Observable<T> {
    return this.request<T>(path, { method: 'DELETE', params }).pipe(map((res) => res.data));
  }

  /**
   * Petición de bajo nivel: devuelve el **sobre completo** `{ data, message }`.
   *
   * Se usa cuando el consumidor necesita el mensaje del backend además del
   * payload (por ejemplo, para mostrar la confirmación de la Tabla 3).
   */
  request<T>(path: string, options: ApiRequestOptions = {}): Observable<ApiResponse<T>> {
    const url = this.url(path);
    const params = this.toParams(options.params);
    const body = options.body;

    let response$: Observable<unknown>;
    switch (options.method ?? 'GET') {
      case 'POST':
        response$ = this.http.post(url, body, { params });
        break;
      case 'PUT':
        response$ = this.http.put(url, body, { params });
        break;
      case 'PATCH':
        response$ = this.http.patch(url, body, { params });
        break;
      case 'DELETE':
        response$ = this.http.delete(url, { params });
        break;
      default:
        response$ = this.http.get(url, { params });
    }

    return response$.pipe(
      map((response) => this.toEnvelope<T>(response)),
      catchError((error: unknown) => throwError(() => toApiError(error))),
    );
  }

  /** Antepone la URL base de la API y normaliza la barra inicial. */
  private url(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${APP_CONFIG.apiUrl}${normalizedPath}`;
  }

  /**
   * Convierte los parámetros de consulta en `HttpParams`.
   *
   * - Los valores `undefined`, `null` y `''` se **omiten**: no se envía
   *   `estado=` vacío al backend.
   * - Los arrays se envían como parámetros repetidos (`?estado=A&estado=B`).
   */
  private toParams(params?: ApiQueryParams): HttpParams | undefined {
    if (!params) {
      return undefined;
    }

    let httpParams = new HttpParams();
    let added = false;

    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') {
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value as readonly (string | number | boolean)[]) {
          if (item === undefined || item === null || item === '') {
            continue;
          }
          httpParams = httpParams.append(key, String(item));
          added = true;
        }
        continue;
      }

      httpParams = httpParams.append(key, String(value));
      added = true;
    }

    return added ? httpParams : undefined;
  }

  /**
   * Desenvuelve el sobre `{ data, message }` del backend.
   *
   * Si la respuesta no viene envuelta (endpoints que no usan el sobre), se
   * devuelve tal cual para no romper la lectura del payload.
   */
  private toEnvelope<T>(response: unknown): ApiResponse<T> {
    if (response && typeof response === 'object' && 'data' in (response as object)) {
      const envelope = response as ApiResponse<T>;
      return { data: envelope.data, message: envelope.message };
    }

    return { data: response as T, message: undefined };
  }
}
