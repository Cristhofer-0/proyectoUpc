import { environment } from '../../../environments/environment';

/** Constantes de la aplicación. Cambia aquí, no en los servicios. */
export const APP_CONFIG = {
  appName: 'SIGET',
  appDescription: 'Sistema de Gestión de Tickets de Soporte Técnico',
  apiUrl: environment.apiUrl,
  /** Clave del `localStorage` donde se persiste la sesión (token + usuario + roles). */
  sessionStorageKey: 'siget.session',
} as const;
