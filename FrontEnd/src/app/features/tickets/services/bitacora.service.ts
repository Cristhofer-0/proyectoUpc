/**
 * Servicio de la bitácora del ticket (E2-T1, HU-007).
 *
 * La bitácora es la **línea de tiempo auditable** del ticket: cada
 * intervención (asignación, cambio de estado, comentario o reapertura) queda
 * registrada con su autor, su fecha y su hora (CP-017).
 *
 * Se separa de {@link TicketService} porque tiene su propio par de endpoints
 * (`GET`/`POST /api/tickets/{id}/bitacora`) y porque la usan componentes
 * distintos: el detalle del ticket y el panel de bitácora.
 */

import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import { BackendBitacoraDto, mapBitacoraDto } from '../../../core/http/backend-mappers';
import { Bitacora, ImagenBitacora, TipoBitacora } from '../../../shared/models/bitacora';

/**
 * Cuerpo del registro de una intervención en la bitácora.
 *
 * El tipo distingue el origen de la entrada: `COMENTARIO` es el que
 * escribe el usuario desde el formulario de avances; `ASIGNACION`,
 * `CAMBIO_ESTADO` y `REAPERTURA` los genera el propio backend.
 */
export interface BitacoraRegistro {
  /** Texto de la intervención (obligatorio). */
  comentario: string;
  /** Tipo de la intervención. */
  tipo: TipoBitacora;
  /** Imagen opcional de evidencia adjunta al avance. */
  imagen?: ImagenBitacora;
  /** Archivo binario de imagen a subir por multipart/form-data hacia MinIO. */
  archivo?: File;
}

/**
 * Servicio de la bitácora (HU-007).
 *
 * Los errores llegan normalizados como `ApiHttpError`; un 400 de validación
 * trae el detalle del campo `comentario` en `errors`.
 */
@Injectable({ providedIn: 'root' })
export class BitacoraService {
  private readonly api = inject(ApiService);

  /**
   * Historial de intervenciones de un ticket (HU-007).
   *
   * @param ticketId Identificador del ticket.
   * @returns Las entradas de la bitácora (el backend las devuelve en orden
   *          cronológico; la interfaz vuelve a ordenarlas para garantizarlo).
   */
  listar(ticketId: string): Observable<Bitacora[]> {
    return this.api
      .get<BackendBitacoraDto[]>(`/tickets/${ticketId}/bitacora`)
      .pipe(map((items) => items.map(mapBitacoraDto)));
  }

  /**
   * Registra un comentario (o avance) en la bitácora del ticket (HU-007).
   *
   * @param ticketId Identificador del ticket.
   * @param registro Comentario y tipo de la intervención.
   */
  registrar(ticketId: string, registro: BitacoraRegistro): Observable<Bitacora> {
    if (registro.archivo) {
      const formData = new FormData();
      formData.append('tipo', registro.tipo);
      formData.append('comentario', registro.comentario);
      formData.append('imagen', registro.archivo, registro.archivo.name);
      return this.api
        .post<BackendBitacoraDto, FormData>(`/tickets/${ticketId}/bitacora`, formData)
        .pipe(map(mapBitacoraDto));
    }
    const body = {
      tipo: registro.tipo,
      comentario: registro.comentario,
    };
    return this.api
      .post<BackendBitacoraDto, typeof body>(`/tickets/${ticketId}/bitacora`, body)
      .pipe(map(mapBitacoraDto));
  }
}
