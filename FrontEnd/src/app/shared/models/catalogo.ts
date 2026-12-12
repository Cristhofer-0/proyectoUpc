/**
 * Catálogos administrables de SIGET: categorías, prioridades y estados.
 *
 * Estos modelos corresponden a las entidades que el **Administrador** gestiona
 * desde `features/catalogs/catalog-admin` (HU-008) mediante los endpoints CRUD
 * `/api/categorias`, `/api/prioridades` y `/api/estados`.
 *
 * Son **distintos** de las proyecciones de sólo lectura que aparecen dentro de
 * un ticket (`CategoriaTicket` y `PrioridadTicket`, en `ticket.ts`): aquí vive
 * el registro completo que el backend expone en los endpoints de administración
 * (con `activo`, `slaHoras`, `orden` y `esFinal`), mientras que dentro del
 * ticket sólo viaja el identificador y el nombre para poder pintarlo.
 */

/**
 * Categoría de ticket (catálogo administrable).
 *
 * Ejemplos: "Hardware", "Software", "Red", "Accesos".
 */
export interface Categoria {
  /** Identificador de la categoría. */
  id: string;
  /** Nombre de la categoría, tal como se muestra en el formulario del ticket. */
  nombre: string;
  /** Descripción opcional del alcance de la categoría. */
  descripcion?: string;
  /**
   * Si la categoría está activa.
   *
   * Las categorías inactivas se conservan para no romper el histórico de los
   * tickets ya creados, pero dejan de ofrecerse al registrar un ticket nuevo.
   */
  activo: boolean;
}

/**
 * Prioridad de ticket (catálogo administrable).
 *
 * Ejemplos: "Alta", "Media", "Baja".
 */
export interface Prioridad {
  /** Identificador de la prioridad. */
  id: string;
  /** Nombre de la prioridad. */
  nombre: string;
  /** Descripción opcional de la prioridad. */
  descripcion?: string;
  /** Si la prioridad está activa. */
  activo: boolean;
  /**
   * **SLA de la prioridad, expresado en horas**.
   *
   * Es el plazo comprometido con el solicitante desde la creación del ticket.
   * El backend lo usa para calcular el vencimiento (`slaVencido`) y el tablero
   * de indicadores lo usa para el porcentaje de cumplimiento del SLA.
   */
  slaHoras: number;
  /** Nivel numérico de prioridad en el backend (1 = mayor prioridad). */
  nivel?: number;
  /** Tiempo máximo de primera respuesta en minutos. */
  tiempoRespuestaMin?: number;
  /** Tiempo máximo de resolución en minutos. */
  tiempoResolucionMin?: number;
}

/**
 * Estado del ciclo de vida de un ticket (catálogo administrable).
 *
 * El catálogo se siembra con los 7 estados del flujo: `Nuevo`, `En análisis`,
 * `En atención`, `En espera de terceros`, `Resuelto`, `Cerrado` y `Reabierto`.
 * Como el catálogo es administrable, el backend puede añadir otros estados;
 * por eso el nombre es una cadena libre y no la unión {@link EstadoTicket}.
 */
export interface Estado {
  /** Identificador del estado. */
  id: string;
  /** Código estable del estado en el backend (por ejemplo, `EN_ANALISIS`). */
  codigo?: string;
  /** Nombre del estado, tal como se muestra en la interfaz. */
  nombre: string;
  /** Descripción opcional del significado del estado. */
  descripcion?: string;
  /** Color hexadecimal del estado para mostrar en la interfaz. */
  color?: string;
  /** Si el estado está activo. */
  activo: boolean;
  /**
   * **Posición del estado dentro del flujo** (1, 2, 3…).
   *
   * Determina el orden en que se pintan las transiciones y en que se muestra
   * la línea de tiempo del ticket.
   */
  orden: number;
  /**
   * Si el estado es **final**.
   *
   * Un estado final no admite transiciones de salida, salvo la reapertura
   * (HU-010), que el backend valida como una excepción explícita.
   */
  esFinal: boolean;
}
