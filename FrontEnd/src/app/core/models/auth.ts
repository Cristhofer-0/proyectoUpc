/** Usuario autenticado tal como lo devuelve el backend. */
export interface Auth {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

/** Credenciales que travelan en el POST /auth/login. */
export interface LoginCredentials {
  email: string;
  password: string;
}

/** Respuesta de POST /auth/login. */
export interface AuthSession {
  token: string;
  user: Auth;
}
