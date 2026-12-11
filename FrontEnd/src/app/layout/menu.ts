import { RolNombre } from '../shared/models/usuario';

/** Identificador del icono SVG que representa cada entrada del menú. */
export type MenuIcon = 'home' | 'tickets' | 'my-tickets' | 'dashboard' | 'catalogs' | 'users';

/** Agrupación visual de la barra lateral. */
export type MenuSection = 'operacion' | 'administracion';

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
  /** Descripción breve de la sección; la usa la pantalla de inicio. */
  descripcion: string;
  /** Ruta de la sección. */
  ruta: string;
  /** Roles que pueden ver esta entrada. */
  roles: readonly RolNombre[];
  /** Icono de la entrada en la barra lateral. */
  icono?: MenuIcon;
  /** Sección de la barra lateral a la que pertenece la entrada. */
  seccion?: MenuSection;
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
    descripcion: 'Áreas del sistema disponibles para tu rol.',
    ruta: '/',
    roles: TODOS_LOS_ROLES,
    icono: 'home',
    seccion: 'operacion',
    exacto: true,
  },
  {
    etiqueta: 'Tickets',
    descripcion: 'Bandeja de trabajo: filtros, ordenamiento y paginación de los tickets.',
    ruta: '/tickets',
    roles: ['TECNICO', 'COORDINADOR', 'ADMINISTRADOR'],
    icono: 'tickets',
    seccion: 'operacion',
  },
  {
    etiqueta: 'Mis tickets',
    descripcion: 'Los tickets que registraste, con su estado y su SLA.',
    ruta: '/tickets/mios',
    roles: ['SOLICITANTE'],
    icono: 'my-tickets',
    seccion: 'operacion',
    exacto: true,
  },
  {
    etiqueta: 'Tablero',
    descripcion: 'Indicadores de volumen, cumplimiento de SLA y tiempos de resolución.',
    ruta: '/tablero',
    roles: ['COORDINADOR', 'ADMINISTRADOR'],
    icono: 'dashboard',
    seccion: 'operacion',
  },
  {
    etiqueta: 'Catálogos',
    descripcion: 'Categorías, prioridades y estados del ciclo de vida.',
    ruta: '/admin/catalogos',
    roles: ['ADMINISTRADOR'],
    icono: 'catalogs',
    seccion: 'administracion',
  },
  {
    etiqueta: 'Usuarios',
    descripcion: 'Alta, edición, roles y activación de usuarios.',
    ruta: '/admin/usuarios',
    roles: ['ADMINISTRADOR'],
    icono: 'users',
    seccion: 'administracion',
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
