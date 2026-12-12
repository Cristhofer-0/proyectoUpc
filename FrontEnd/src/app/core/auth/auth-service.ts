import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';
import { RolNombre } from '../../shared/models/usuario';
import { APP_CONFIG } from '../config/app-config';
import { ApiService } from '../http/api-service';
import {
  BackendSesionDto,
  BackendUsuarioSesionDto,
  mapSesionDto,
  mapUsuarioSesionDto,
} from '../http/backend-mappers';
import { Auth, AuthSession, CodigoPermiso, LoginCredentials } from '../models/auth';

/**
 * Sesión del usuario: login, logout, token JWT, usuario y roles.
 *
 * La sesión se guarda en `localStorage`, de modo que **sobrevive a un refresco
 * de página**: al arrancar, el servicio la lee del almacenamiento del
 * navegador. En memoria vive como un signal, así que la interfaz se actualiza
 * sola al iniciar sesión o al cerrarla.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  /** Sesión en memoria; se inicializa con lo que haya en `localStorage`. */
  private readonly session = signal<AuthSession | null>(this.restoreSession());

  /**
   * Token JWT de la sesión actual; `null` si no hay sesión.
   *
   * Se lee siempre del estado actual (memoria o `localStorage`) para que el
   * `authInterceptor` nunca envíe un token caducado.
   */
  get token(): string | null {
    return this.session()?.token ?? this.restoreSession()?.token ?? null;
  }

  /** Usuario de la sesión actual; `null` si no hay sesión. */
  readonly user = computed(() => this.session()?.user ?? null);

  /** Roles del usuario de la sesión actual; lista vacía si no hay sesión. */
  readonly roles = computed<RolNombre[]>(() => this.session()?.user.roles ?? []);

  /** Permisos granulares del usuario de la sesión actual; lista vacía si no hay sesión. */
  readonly permisos = computed<CodigoPermiso[]>(() => this.session()?.user.permisos ?? []);

  /** Inicia sesión contra `POST /api/auth/login` y persiste token, usuario, rol y permisos. */
  login(credentials: LoginCredentials): Observable<AuthSession> {
    return this.api.post<BackendSesionDto, LoginCredentials>('/auth/login', credentials).pipe(
      map(mapSesionDto),
      tap((session) => this.store(session)),
    );
  }

  /**
   * Consulta el usuario autenticado actual en `GET /api/auth/me` y actualiza
   * el perfil, rol y permisos en la sesión almacenada.
   */
  me(): Observable<Auth> {
    return this.api.get<BackendUsuarioSesionDto>('/auth/me').pipe(
      map(mapUsuarioSesionDto),
      tap((user) => {
        const current = this.session() ?? this.restoreSession();
        if (current) {
          this.store({ ...current, user });
        }
      }),
    );
  }

  /**
   * Cierra la sesión: borra el token y los datos del usuario del
   * `localStorage` y vuelve al login.
   *
   * @param returnUrl URL a la que volver tras iniciar sesión de nuevo.
   */
  logout(returnUrl?: string): void {
    this.clear();
    this.router.navigate(['/login'], returnUrl ? { queryParams: { returnUrl } } : undefined);
  }

  /** Indica si hay una sesión iniciada. */
  isAuthenticated(): boolean {
    return this.token !== null;
  }

  /** Indica si el usuario tiene **alguno** de los roles indicados. */
  hasRole(...roles: RolNombre[]): boolean {
    const actuales = this.roles().map((rol) => rol.toUpperCase());
    return roles.some((rol) => actuales.includes(rol.toUpperCase()));
  }

  /** Indica si el usuario tiene **alguno** de los permisos granulares indicados. */
  hasPermission(...permisos: CodigoPermiso[]): boolean {
    const actuales = this.permisos();
    return permisos.some((permiso) => actuales.includes(permiso));
  }

  /** Guarda la sesión en memoria y en `localStorage`. */
  private store(session: AuthSession): void {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(session));
    this.session.set(session);
  }

  /** Lee la sesión persistida en `localStorage`, si la hay y es válida. */
  private restoreSession(): AuthSession | null {
    const raw = localStorage.getItem(APP_CONFIG.sessionStorageKey);
    if (!raw) {
      return null;
    }

    try {
      const session = JSON.parse(raw) as AuthSession;
      return session?.token && session?.user ? session : null;
    } catch {
      return null;
    }
  }

  /** Borra la sesión persistida y la de memoria. */
  private clear(): void {
    localStorage.removeItem(APP_CONFIG.sessionStorageKey);
    this.session.set(null);
  }
}
