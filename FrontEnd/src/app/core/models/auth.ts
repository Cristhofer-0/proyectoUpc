import { RolNombre } from '../../shared/models/usuario';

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
}

/** Credenciales que travelan en el POST /auth/login. */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Respuesta de POST /auth/login.
 *
 * Es también el contenido que `AuthService` persiste en `localStorage`, de
 * modo que la sesión (token, usuario y roles) sobrevive a un refresco de
 * página.
 */
export interface AuthSession {
  token: string;
  user: Auth;
}
