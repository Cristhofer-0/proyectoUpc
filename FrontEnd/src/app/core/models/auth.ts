import { RolNombre } from '../../shared/models/usuario';

/**
 * Permisos granulares del sistema (`CodigoPermiso.java`).
 */
export type CodigoPermiso =
  | 'TICKET_CREAR'
  | 'TICKET_VER_PROPIOS'
  | 'TICKET_VER_ASIGNADOS'
  | 'TICKET_VER_TODOS'
  | 'TICKET_ASIGNAR'
  | 'TICKET_CAMBIAR_ESTADO'
  | 'TICKET_REABRIR'
  | 'BITACORA_ESCRIBIR'
  | 'BITACORA_VER'
  | 'CATALOGO_ADMIN'
  | 'USUARIO_ADMIN'
  | 'REPORTE_VER';

/**
 * Usuario autenticado tal como lo devuelve el backend.
 *
 * Los roles se tipan con {@link RolNombre}, que es la fuente canónica de los
 * roles del dominio (ver `shared/models/usuario.ts`).
 */
export interface Auth {
  id: string;
  email: string;
  fullName: string;
  roles: RolNombre[];
  permisos?: CodigoPermiso[];
}

/** Credenciales que viajan en el POST /api/auth/login. */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Sesión autenticada normalizada (mapeada desde `SesionDTO` de `POST /api/auth/login`).
 *
 * Es también el contenido que `AuthService` persiste en `localStorage`, de
 * modo que la sesión (token, usuario, roles y permisos) sobrevive a un refresco
 * de página.
 */
export interface AuthSession {
  token: string;
  tokenType?: string;
  expiresIn?: number;
  user: Auth;
}
