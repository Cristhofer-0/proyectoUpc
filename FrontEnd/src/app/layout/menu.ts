import { RolNombre } from '../shared/models/usuario';

/**
 * **Lista declarativa del menú lateral.**
 *
 * Cada entrada declara los **roles que pueden verla**. El `Sidebar` filtra
 * esta lista contra los roles de la sesión, de modo que cada usuario ve
 * únicamente sus opciones (criterio PM-01 del enunciado).
 *
 * Añadir una sección al sistema es **añadir una entrada aquí**: no hace
 * falta tocar la plantilla del menú.
 */
export interface MenuEntry {
  /** Texto que se muestra en el menú. */
  etiqueta: string;
  /** Ruta de la sección. */
  ruta: string;
  /** Roles que pueden ver esta entrada. */
  roles: readonly RolNombre[];
  /**
   * Si la entrada sólo debe quedar activa en su ruta exacta.
   *
   * `true` para las secciones de nivel superior ("Inicio", "Mis tickets"),
   * `false` para las que tienen sub-rutas.
   */
  exacto?: boolean;
}

/** Los cuatro roles del sistema. */
export const TODOS_LOS_ROLES: readonly RolNombre[] = [
  'SOLICITANTE',
  'TECNICO',
  'COORDINADOR',
  'ADMINISTRADOR',
];

/**
 * Entradas del menú lateral, en el orden en que se muestran.
 *
 * - `Inicio` lo ven todos los usuarios con sesión.
 * - `Tickets` es la bandeja de trabajo de quienes atienden incidencias.
 * - `Mis tickets` es la vista personal del solicitante.
 * - `Tablero` es el de indicadores, para quien coordina.
 * - `Catálogos` y `Usuarios` son la administración del sistema.
 */
export const MENU_ENTRIES: readonly MenuEntry[] = [
  {
    etiqueta: 'Inicio',
    ruta: '/',
    roles: TODOS_LOS_ROLES,
    exacto: true,
  },
  {
    etiqueta: 'Tickets',
    ruta: '/tickets',
    roles: ['TECNICO', 'COORDINADOR', 'ADMINISTRADOR'],
  },
  {
    etiqueta: 'Mis tickets',
    ruta: '/tickets/mios',
    roles: ['SOLICITANTE'],
    exacto: true,
  },
  {
    etiqueta: 'Tablero',
    ruta: '/tablero',
    roles: ['COORDINADOR', 'ADMINISTRADOR'],
  },
  {
    etiqueta: 'Catálogos',
    ruta: '/admin/catalogos',
    roles: ['ADMINISTRADOR'],
  },
  {
    etiqueta: 'Usuarios',
    ruta: '/admin/usuarios',
    roles: ['ADMINISTRADOR'],
  },
];

/**
 * Etiqueta legible de cada rol, para el badge de la cabecera.
 *
 * Traduce el nombre técnico (`TECNICO`) al rótulo que ve el usuario
 * ("Técnico").
 */
export const ETIQUETA_ROL: Record<RolNombre, string> = {
  SOLICITANTE: 'Solicitante',
  TECNICO: 'Técnico',
  COORDINADOR: 'Coordinador',
  ADMINISTRADOR: 'Administrador',
};
