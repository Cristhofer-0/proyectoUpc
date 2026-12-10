import { environment } from '../../../environments/environment';

/** Constantes de la aplicación. Cambia aquí, no en los servicios. */
export const APP_CONFIG = {
  appName: 'proyectoUpc',
  apiUrl: environment.apiUrl,
  tokenStorageKey: 'upc.access_token',
} as const;
