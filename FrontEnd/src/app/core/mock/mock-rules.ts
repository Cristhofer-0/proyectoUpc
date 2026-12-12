/**
 * Reglas de negocio del backend simulado.
 *
 * Este módulo es **lógica pura**: no depende de Angular ni del estado en
 * memoria. Concentra las reglas que el enunciado (capítulo I, §1) exige que
 * el **servidor** sea la autoridad:
 *
 * 1. La matriz de transiciones de estado (CP-001 / CP-015).
 * 2. El cálculo del SLA y de las horas restantes (CP-010).
 * 3. Las condiciones de reapertura (CP-008).
 * 4. Los permisos por rol (CP-007 / CP-013).
 * 5. El código correlativo del ticket (CP-006).
 * 6. Los indicadores del tablero de reportes (CP-010 / CP-019).
 *
 * Todas las funciones son puras y deterministas: reciben los datos y
 * devuelven el resultado. La hora actual se recibe como parámetro
 * (`ahora`) para que las pruebas sean estables.
 */

import { Bitacora } from '../../shared/models/bitacora';
import { Indicadores } from '../../shared/models/indicadores';
import { EstadoTicket, Ticket } from '../../shared/models/ticket';
import { RolNombre, UsuarioResumen } from '../../shared/models/usuario';

/**
 * Orden canónico de los 7 estados del ciclo de vida.
 *
 * Se usa para validar los nombres de estado que llegan por la API y para
 * presentar los indicadores siempre con las mismas 7 barras (aunque some
 * estado tenga cero tickets).
 */
export const ORDEN_ESTADOS: readonly EstadoTicket[] = [
  'Nuevo',
  'En análisis',
  'En atención',
  'En espera de terceros',
  'Resuelto',
  'Cerrado',
  'Reabierto',
];

/**
 * **Matriz de transiciones** del ciclo de vida del ticket.
 *
 * Es la autoridad del flujo: una transición que no aparece en esta tabla se
 * rechaza con **409** (CP-001) y el mensaje explica la regla incumplida.
 *
 * | Estado actual     | Transiciones permitidas                  |
 * | ----------------- | ----------------------------------------- |
 * | `Nuevo`          | `En análisis`                            |
 * | `En análisis`    | `En atención`, `En espera de terceros`    |
 * | `En espera de terceros` | `En atención`                    |
 * | `En atención`     | `En espera de terceros`, `Resuelto`      |
 * | `Resuelto`       | `Cerrado`                                |
 * | `Cerrado`        | (ninguna; sólo la reapertura)            |
 * | `Reabierto`      | `En análisis`                            |
 */
export const MATRIZ_TRANSICIONES: Readonly<Record<EstadoTicket, readonly EstadoTicket[]>> = {
  Nuevo: ['En análisis'],
  'En análisis': ['En atención', 'En espera de terceros'],
  'En espera de terceros': ['En atención'],
  'En atención': ['En espera de terceros', 'Resuelto'],
  Resuelto: ['Cerrado'],
  Cerrado: [],
  Reabierto: ['En análisis'],
};

/**
 * Estados en los que el ticket **sigue abierto**: el SLA continúa corriendo.
 */
export const ESTADOS_ABIERTOS: readonly EstadoTicket[] = [
  'Nuevo',
  'En análisis',
  'En atención',
  'En espera de terceros',
  'Reabierto',
];

/** Estados en los que el ticket ya tiene una resolución (SLA cerrado). */
export const ESTADOS_RESUELTOS: readonly EstadoTicket[] = ['Resuelto', 'Cerrado'];

/** Roles que pueden consultar el tablero de indicadores (HU-009). */
const ROLES_INDICADORES: readonly RolNombre[] = ['COORDINADOR', 'ADMINISTRADOR'];

/** Roles que pueden registrar comentarios en la bitácora (HU-007). */
const ROLES_COMENTAR: readonly RolNombre[] = [
  'SOLICITANTE',
  'TECNICO',
  'COORDINADOR',
  'ADMINISTRADOR',
];

/**
 * Indica si un nombre de estado pertenece al flujo de SIGET.
 *
 * El catálogo de estados es administrable, así que su `nombre` es una cadena
 * libre; esta comprobación evita que un estado ajeno al flujo entre en la
 * matriz de transiciones.
 */
export function esEstadoTicket(nombre: string): nombre is EstadoTicket {
  return (ORDEN_ESTADOS as readonly string[]).includes(nombre);
}

/** Estados destino permitidos desde el estado indicado. */
export function transicionesPermitidas(estado: EstadoTicket): EstadoTicket[] {
  return [...(MATRIZ_TRANSICIONES[estado] ?? [])];
}

/** Indica si la transición `desde → hacia` está permitida por la matriz. */
export function puedeTransicionar(desde: EstadoTicket, hacia: EstadoTicket): boolean {
  return transicionesPermitidas(desde).includes(hacia);
}

/**
 * Mensaje de la regla incumplida para una transición no permitida.
 *
 * El texto viaja en el `message` del **409**, que es lo que la interfaz
 * muestra al usuario (CP-001 / CP-015): explica qué se intentó hacer y qué
 * transiciones sí son posibles.
 */
export function mensajeTransicionInvalida(desde: EstadoTicket, hacia: EstadoTicket): string {
  const permitidas = transicionesPermitidas(desde);

  if (permitidas.length === 0) {
    return (
      `No se puede cambiar el estado de «${desde}» a «${hacia}»: «${desde}» es un estado final ` +
      'sin transiciones de salida. La única forma de continuar es la reapertura del ticket.'
    );
  }

  return (
    `No se puede cambiar el estado de «${desde}» a «${hacia}». ` +
    `Las transiciones permitidas desde «${desde}» son: ${permitidas.join(', ')}.`
  );
}

/**
 * Resultado del cálculo del SLA de un ticket.
 */
export interface CalculoSla {
  /** SLA comprometido, en horas, según la prioridad. */
  slaHoras: number;
  /** `true` cuando el SLA se venció y el ticket sigue abierto. */
  slaVencido: boolean;
  /** Horas que faltan para el vencimiento; `null` si ya venció o terminó. */
  horasRestantesSla: number | null;
}

/**
 * Calcula el SLA de un ticket (CP-010).
 *
 * - `slaVencido`: el ticket sigue abierto y ha transcurrido más de `slaHoras`
 *   desde su creación.
 * - `horasRestantesSla`: `slaHoras - transcurridas`; es `null` si el ticket
 *   ya está resuelto o cerrado, o si el SLA ya venció (en ese caso el dato
 *   relevante es `slaVencido`).
 */
export function calcularSla(
  creadoEn: string,
  slaHoras: number,
  estado: EstadoTicket,
  ahora: Date = new Date(),
): CalculoSla {
  const transcurridas = horasEntre(creadoEn, ahora);
  const abierto = ESTADOS_ABIERTOS.includes(estado);
  const vencido = abierto && transcurridas > slaHoras;

  return {
    slaHoras,
    slaVencido: vencido,
    horasRestantesSla: abierto && !vencido ? redondear(slaHoras - transcurridas, 2) : null,
  };
}

/** Indica si el ticket está en un estado en el que todavía puede reabrirse. */
export function puedeReabrir(estado: EstadoTicket): boolean {
  return estado === 'Resuelto' || estado === 'Cerrado';
}

/** El rol ve todos los tickets (coordinador y administrador). */
export function puedeVerTodos(rol: RolNombre): boolean {
  return rol === 'COORDINADOR' || rol === 'ADMINISTRADOR';
}

/** El rol puede registrar tickets (sólo el solicitante, según el enunciado). */
export function puedeCrearTicket(rol: RolNombre): boolean {
  return rol === 'SOLICITANTE';
}

/** El rol puede asignar tickets a un técnico (coordinador y administrador). */
export function puedeAsignarTicket(rol: RolNombre): boolean {
  return rol === 'COORDINADOR' || rol === 'ADMINISTRADOR';
}

/** El rol puede cambiar el estado de un ticket (técnico y coordinador). */
export function puedeCambiarEstado(rol: RolNombre): boolean {
  return rol === 'TECNICO' || rol === 'COORDINADOR';
}

/** El rol puede registrar comentarios en la bitácora. */
export function puedeComentar(rol: RolNombre): boolean {
  return ROLES_COMENTAR.includes(rol);
}

/** El rol puede reabrir un ticket (sólo el solicitante que lo registró). */
export function puedeReabrirTicket(rol: RolNombre): boolean {
  return rol === 'SOLICITANTE';
}

/** El rol puede administrar los catálogos (categorías, prioridades, estados). */
export function puedeAdministrarCatalogos(rol: RolNombre): boolean {
  return rol === 'ADMINISTRADOR';
}

/** El rol puede administrar los usuarios y sus roles. */
export function puedeAdministrarUsuarios(rol: RolNombre): boolean {
  return rol === 'ADMINISTRADOR';
}

/** El rol puede consultar el tablero de indicadores. */
export function puedeVerIndicadores(rol: RolNombre): boolean {
  return ROLES_INDICADORES.includes(rol);
}

/**
 * Indica si el usuario puede ver el ticket (CP-013).
 *
 * - `SOLICITANTE`: únicamente los tickets que registró.
 * - `TECNICO`: los que tiene asignados, los que aún no están asignados a
 *   nadie y los que él mismo registró.
 * - `COORDINADOR` y `ADMINISTRADOR`: todos.
 */
export function puedeVerTicket(
  rol: RolNombre,
  usuarioId: string,
  ticket: { solicitante: UsuarioResumen; tecnico: UsuarioResumen | null },
): boolean {
  if (puedeVerTodos(rol)) {
    return true;
  }

  if (rol === 'SOLICITANTE') {
    return ticket.solicitante.id === usuarioId;
  }

  if (!ticket.tecnico) {
    return true;
  }

  return ticket.tecnico.id === usuarioId || ticket.solicitante.id === usuarioId;
}

/**
 * Genera el código correlativo del ticket: `TKT-0001`, `TKT-0002`, …
 *
 * El número se obtiene del contador de la base de datos en memoria, de modo
 * que la secuencia es única e irrepetible (CP-006).
 */
export function generarCodigoTicket(secuencia: number): string {
  return `TKT-${String(secuencia).padStart(4, '0')}`;
}

/**
 * Ticket con los datos mínimos que necesita el cálculo de indicadores.
 */
export interface TicketParaIndicadores {
  estado: EstadoTicket;
  prioridad: { id: string; nombre: string };
  tecnico: UsuarioResumen | null;
  slaHoras: number;
  creadoEn: string;
  fechaResolucion: string | null;
  bitacora?: Bitacora[];
}

/**
 * Calcula los 8 indicadores del tablero de reportes (HU-009, CP-010, CP-019).
 *
 * - `tiempoPromedioPrimeraRespuestaHoras`: media del tiempo entre la
 *   creación del ticket y la **primera entrada de bitácora** posterior a ella.
 * - `tiempoPromedioResolucionHoras`: media del tiempo entre la creación y
 *   la resolución (`fechaResolucion`).
 * - `cumplimientoSlaPorcentaje`: porcentaje de tickets cuyo SLA **no** se
 *   ha vencido (resueltos a tiempo o todavía dentro de plazo).
 * - `slaVencidoPorcentaje`: porcentaje de tickets cuyo SLA venció sin
 *   resolverse.
 *
 * Los dos porcentajes usan el total de tickets del período como denominador
 * y, por tanto, suman 100.
 */
export function calcularIndicadores(
  tickets: readonly TicketParaIndicadores[],
  ahora: Date = new Date(),
): Indicadores {
  const totalTickets = tickets.length;

  const porEstado = ORDEN_ESTADOS.map((estado) => ({
    estado,
    total: tickets.filter((ticket) => ticket.estado === estado).length,
  }));

  const porPrioridad = agruparPorNombre(tickets.map((ticket) => ticket.prioridad.nombre)).map(
    ([prioridad, total]) => ({ prioridad, total }),
  );

  const porTecnico = agruparPorNombre(
    tickets
      .filter((ticket) => ticket.tecnico !== null)
      .map((ticket) => ticket.tecnico?.nombre ?? ''),
  )
    .map(([tecnico, total]) => ({ tecnico, total }))
    .sort((a, b) => b.total - a.total || a.tecnico.localeCompare(b.tecnico, 'es'));

  const primeraRespuesta = tickets
    .map((ticket) => horasHastaPrimeraRespuesta(ticket))
    .filter((horas): horas is number => horas !== null);

  const tiempoResolucion = tickets
    .filter((ticket) => ticket.fechaResolucion !== null)
    .map((ticket) => horasEntre(ticket.creadoEn, ticket.fechaResolucion as string));

  const vencidos = tickets.filter(
    (ticket) =>
      ESTADOS_ABIERTOS.includes(ticket.estado) &&
      horasEntre(ticket.creadoEn, ahora) > ticket.slaHoras,
  ).length;

  return {
    totalTickets,
    porEstado,
    porPrioridad,
    porTecnico,
    tiempoPromedioPrimeraRespuestaHoras:
      primeraRespuesta.length > 0 ? redondear(promedio(primeraRespuesta), 2) : 0,
    tiempoPromedioResolucionHoras:
      tiempoResolucion.length > 0 ? redondear(promedio(tiempoResolucion), 2) : 0,
    cumplimientoSlaPorcentaje:
      totalTickets > 0 ? redondear(((totalTickets - vencidos) / totalTickets) * 100, 1) : 0,
    slaVencidoPorcentaje: totalTickets > 0 ? redondear((vencidos / totalTickets) * 100, 1) : 0,
  };
}

/**
 * Calcula las transiciones que puede aplicar el rol indicado.
 *
 * El detalle del ticket expone `transicionesPermitidas[]` para que la interfaz
 * deshabilite las opciones que el servidor no aceptaría.
 */
export function transicionesParaRol(estado: EstadoTicket, rol: RolNombre): EstadoTicket[] {
  return puedeCambiarEstado(rol) ? transicionesPermitidas(estado) : [];
}

/**
 * Devuelve el ticket con los campos de SLA recalculados en el momento de la
 * lectura.
 *
 * El SLA depende de la hora actual, así que **no** se guarda: se recalcula en
 * cada lectura para que un ticket no parezca dentro de plazo después de que
 * su SLA haya vencido.
 */
export function enriquecerTicket(ticket: Ticket, ahora: Date = new Date()): Ticket {
  const sla = calcularSla(ticket.creadoEn, ticket.slaHoras, ticket.estado, ahora);
  return {
    ...ticket,
    slaHoras: sla.slaHoras,
    slaVencido: sla.slaVencido,
    horasRestantesSla: sla.horasRestantesSla,
  };
}

/** Ordena las entradas de bitácora de forma cronológica (CP-017). */
export function ordenarBitacora(entradas: readonly Bitacora[]): Bitacora[] {
  return [...entradas].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
}

/** Horas transcurridas entre dos instantes ISO-8601. */
export function horasEntre(desde: string, hasta: string | Date): number {
  const fin = hasta instanceof Date ? hasta.getTime() : Date.parse(hasta);
  return (fin - Date.parse(desde)) / 3_600_000;
}

/** Redondea un número a un número fijo de decimales. */
export function redondear(valor: number, decimales: number): number {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
}

/** Media aritmética de una lista de números. */
function promedio(valores: readonly number[]): number {
  return valores.reduce((acumulado, valor) => acumulado + valor, 0) / valores.length;
}

/**
 * Horas hasta la primera respuesta: la primera entrada de bitácora
 * posterior a la creación del ticket.
 */
function horasHastaPrimeraRespuesta(ticket: TicketParaIndicadores): number | null {
  const posterior = (ticket.bitacora ?? [])
    .filter((entrada) => Date.parse(entrada.fechaHora) > Date.parse(ticket.creadoEn))
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));

  if (posterior.length === 0) {
    return null;
  }

  return Math.max(0, horasEntre(ticket.creadoEn, posterior[0].fechaHora));
}

/** Agrupa una lista de nombres y devuelve el total de cada grupo. */
function agruparPorNombre(nombres: readonly string[]): [string, number][] {
  const conteo = new Map<string, number>();

  for (const nombre of nombres) {
    conteo.set(nombre, (conteo.get(nombre) ?? 0) + 1);
  }

  return [...conteo.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
}
