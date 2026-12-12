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
import { map, Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
import {
  BackendPaginaResultado,
  BackendUsuarioDto,
  BackendUsuarioResumenDto,
  mapUsuarioDto,
  mapUsuarioResumenDto,
} from '../../../core/http/backend-mappers';
import { RolNombre, Usuario } from '../../../shared/models/usuario';

/**
 * Servicio del directorio de usuarios (HU-011, sólo lectura).
 */
@Injectable({ providedIn: 'root' })
export class DirectorioService {
  private readonly api = inject(ApiService);

  /**
   * Lista los técnicos activos (`GET /api/usuarios/tecnicos`).
   *
   * Disponible para cualquier usuario autenticado (evita 403 en `GET /api/usuarios`
   * para roles que no son Administrador).
   */
  tecnicos(): Observable<Usuario[]> {
    return this.api
      .get<BackendUsuarioResumenDto[]>('/usuarios/tecnicos')
      .pipe(map((items) => items.map(mapUsuarioResumenDto)));
  }

  /**
   * Lista usuarios del sistema, opcionalmente filtrados por rol.
   *
   * @param rol Rol por el que se filtra (por ejemplo, `TECNICO`); si se omite,
   *           se devuelven todos los usuarios.
   */
  usuarios(rol?: RolNombre): Observable<Usuario[]> {
    if (rol === 'TECNICO') {
      return this.tecnicos();
    }
    return this.api
      .get<BackendPaginaResultado<BackendUsuarioDto>>('/usuarios', { rol, size: 100 })
      .pipe(map((pagina) => (pagina.content ?? []).map(mapUsuarioDto)));
  }
}
