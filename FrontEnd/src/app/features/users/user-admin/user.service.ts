import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiQueryParams, ApiService } from '../../../core/http/api-service';
import {
  BackendPaginaResultado,
  BackendRolDto,
  BackendUsuarioDto,
  mapRolDto,
  mapUsuarioDto,
} from '../../../core/http/backend-mappers';
import { Rol, Usuario } from '../../../shared/models/usuario';

/**
 * Datos de alta y edición de un **usuario** (HU-011).
 *
 * El backend espera `{ nombres, apellidos, correo, password, rolId, activo }`.
 * `password` sólo viaja en el alta: en la edición el usuario conserva su
 * contraseña salvo que se envíe una nueva.
 */
export interface UsuarioDatos {
  /** Nombres (primer nombre y nombres intermedios). */
  nombres: string;
  /** Apellidos (paterno y materno). */
  apellidos: string;
  /** Correo institucional; es único en el sistema. */
  correo: string;
  /** Contraseña inicial (sólo en el alta). */
  password?: string;
  /** Identificador del rol asignado, tomado del catálogo de roles. */
  rolId: string;
  /** Si el usuario está activo. */
  activo: boolean;
}

/**
 * Servicio de **administración de usuarios y roles** (HU-011, E3-T2).
 *
 * Consume los endpoints reales de `UsuarioController`:
 * - `GET /api/usuarios` (paginado)
 * - `GET /api/usuarios/{id}`
 * - `POST /api/usuarios`
 * - `PUT /api/usuarios/{id}`
 * - `DELETE /api/usuarios/{id}` (baja lógica)
 * - `GET /api/usuarios/roles`
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly api = inject(ApiService);

  /** Lista el directorio de usuarios (`GET /api/usuarios`). */
  listarUsuarios(params?: ApiQueryParams): Observable<Usuario[]> {
    return this.api
      .get<BackendPaginaResultado<BackendUsuarioDto>>('/usuarios', {
        size: 100,
        ...params,
      })
      .pipe(map((pagina) => (pagina.content ?? []).map(mapUsuarioDto)));
  }

  /** Obtiene un usuario por su identificador (`GET /api/usuarios/{id}`). */
  obtenerUsuario(id: string): Observable<Usuario> {
    return this.api
      .get<BackendUsuarioDto>(`/usuarios/${id}`)
      .pipe(map(mapUsuarioDto));
  }

  /** Crea un usuario nuevo (`POST /api/usuarios`, correo único). */
  crearUsuario(datos: UsuarioDatos): Observable<Usuario> {
    const body = {
      nombres: datos.nombres,
      apellidos: datos.apellidos,
      correo: datos.correo,
      password: datos.password,
      rolId: Number(datos.rolId),
      activo: datos.activo,
    };
    return this.api
      .post<BackendUsuarioDto, typeof body>('/usuarios', body)
      .pipe(map(mapUsuarioDto));
  }

  /** Actualiza un usuario (`PUT /api/usuarios/{id}`). */
  actualizarUsuario(id: string, datos: Partial<UsuarioDatos>): Observable<Usuario> {
    const body: Record<string, unknown> = {};
    if (datos.nombres !== undefined) body['nombres'] = datos.nombres;
    if (datos.apellidos !== undefined) body['apellidos'] = datos.apellidos;
    if (datos.correo !== undefined) body['correo'] = datos.correo;
    if (datos.password !== undefined && datos.password !== '') body['password'] = datos.password;
    if (datos.rolId !== undefined && datos.rolId !== '') body['rolId'] = Number(datos.rolId);
    if (datos.activo !== undefined) body['activo'] = datos.activo;

    return this.api
      .put<BackendUsuarioDto, Record<string, unknown>>(`/usuarios/${id}`, body)
      .pipe(map(mapUsuarioDto));
  }

  /** Da de baja lógica a un usuario (`DELETE /api/usuarios/{id}`). */
  desactivarUsuario(id: string): Observable<void> {
    return this.api.delete<void>(`/usuarios/${id}`);
  }

  /**
   * Lista el catálogo de roles (`GET /api/usuarios/roles`).
   *
   * Es el origen del desplegable de roles del formulario de alta y edición.
   */
  listarRoles(): Observable<Rol[]> {
    return this.api
      .get<BackendRolDto[]>('/usuarios/roles')
      .pipe(map((roles) => roles.map(mapRolDto)));
  }
}
