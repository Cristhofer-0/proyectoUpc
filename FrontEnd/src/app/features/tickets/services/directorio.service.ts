/**
 * Servicio del directorio de usuarios para la feature de tickets (E2-T1).
 *
 * Lo necesitan dos pantallas:
 *
 * - El **filtro por técnico** del listado de tickets (HU-003).
 * - El **diálogo de asignación** (HU-005), que sólo ofrece usuarios con rol
 *   Técnico.
 *
 * El directorio completo es un endpoint de administración (HU-011, lote E3);
 * aquí sólo se consulta en lectura.
 */

import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import { RolNombre, Usuario } from '../../../shared/models/usuario';

/**
 * Servicio del directorio de usuarios (HU-011, sólo lectura).
 */
@Injectable({ providedIn: 'root' })
export class DirectorioService {
  private readonly api = inject(ApiService);

  /**
   * Lista usuarios del sistema, opcionalmente filtrados por rol.
   *
   * @param rol Rol por el que se filtra (por ejemplo, `TECNICO`); si se omite,
   *           se devuelven todos los usuarios.
   */
  usuarios(rol?: RolNombre): Observable<Usuario[]> {
    return this.api.get<Usuario[]>('/usuarios', { rol });
  }
}
