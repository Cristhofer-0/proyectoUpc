import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api-service';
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
 * Habla con la API por HTTP normal (`/api/usuarios` y `/api/roles`) y no
 * conoce el backend simulado, que es sólo un sustituto de desarrollo.
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly api = inject(ApiService);

  /** Lista el directorio de usuarios. */
  listarUsuarios(): Observable<Usuario[]> {
    return this.api.get<Usuario[]>('/usuarios');
  }

  /** Crea un usuario nuevo (correo único). */
  crearUsuario(datos: UsuarioDatos): Observable<Usuario> {
    return this.api.post<Usuario, UsuarioDatos>('/usuarios', datos);
  }

  /** Actualiza un usuario (editar, cambiar de rol o activar/desactivar). */
  actualizarUsuario(id: string, datos: Partial<UsuarioDatos>): Observable<Usuario> {
    return this.api.put<Usuario, Partial<UsuarioDatos>>(`/usuarios/${id}`, datos);
  }

  /**
   * Lista el catálogo de roles.
   *
   * Es el origen del desplegable de roles del formulario de alta y edición.
   */
  listarRoles(): Observable<Rol[]> {
    return this.api.get<Rol[]>('/roles');
  }
}
