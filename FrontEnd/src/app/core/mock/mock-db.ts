/**
 * Base de datos en memoria del backend simulado.
 *
 * Sustituye a la persistencia de Spring Boot: guarda los tickets, los
 * usuarios, los catálogos y la bitácora en objetos de JavaScript que viven
 * mientras la página está abierta.
 *
 * El estado es **efímero** (se reinicia al recargar la página) y **global**:
 * todas las peticiones del mock comparten la misma instancia, de modo que un
 * ticket creado en un `POST` se ve en el `GET` siguiente.
 *
 * Para las pruebas se expone {@link reiniciarDb}, que vuelve a sembrar la base
 * de datos desde cero.
 */

import { Bitacora, ImagenBitacora, TipoBitacora } from '../../shared/models/bitacora';
import { Categoria, Estado, Prioridad } from '../../shared/models/catalogo';
import { Ticket } from '../../shared/models/ticket';
import { Rol, Usuario, UsuarioResumen } from '../../shared/models/usuario';
import {
  CATEGORIAS_SEMILLA,
  crearTicketsSemilla,
  ESTADOS_SEMILLA,
  PRIORIDADES_SEMILLA,
  ROLES_SEMILLA,
  USUARIOS_SEMILLA,
} from './mock-seed';
import { generarCodigoTicket } from './mock-rules';

/**
 * Usuario del mock: la entidad de dominio {@link Usuario} más la contraseña,
 * que sólo existe en el mock (en producción sería un hash en base de datos).
 */
export interface UsuarioMock extends Usuario {
  /** Contraseña en claro. **Sólo existe en el mock.** */
  password: string;
}

/** Estado completo de la base de datos en memoria. */
export interface MockDb {
  /** Usuarios del sistema (incluye la contraseña del mock). */
  usuarios: UsuarioMock[];
  /** Catálogo de roles. */
  roles: Rol[];
  /** Catálogo de categorías. */
  categorias: Categoria[];
  /** Catálogo de prioridades (con su SLA en horas). */
  prioridades: Prioridad[];
  /** Catálogo de estados del ciclo de vida. */
  estados: Estado[];
  /** Tickets con su bitácora. */
  tickets: Ticket[];
  /** Siguiente número del código correlativo de ticket (CP-006). */
  secuenciaTicket: number;
  /** Siguiente número de la bitácora. */
  secuenciaBitacora: number;
}

/** Instancia global de la base de datos en memoria. */
let db: MockDb | null = null;

/**
 * Devuelve la base de datos en memoria, creándola con la semilla la primera
 * vez que se usa.
 */
export function obtenerDb(): MockDb {
  if (!db) {
    db = crearDbSemilla();
  }
  return db;
}

/**
 * Vuelve a sembrar la base de datos desde cero.
 *
 * La usan las pruebas para partir siempre del mismo estado.
 */
export function reiniciarDb(): MockDb {
  db = crearDbSemilla();
  return db;
}

/** Construye una base de datos nueva a partir de la semilla. */
export function crearDbSemilla(): MockDb {
  const tickets = crearTicketsSemilla();

  return {
    usuarios: USUARIOS_SEMILLA.map((usuario) => ({ ...usuario })),
    roles: ROLES_SEMILLA.map((rol) => ({ ...rol })),
    categorias: CATEGORIAS_SEMILLA.map((categoria) => ({ ...categoria })),
    prioridades: PRIORIDADES_SEMILLA.map((prioridad) => ({ ...prioridad })),
    estados: ESTADOS_SEMILLA.map((estado) => ({ ...estado })),
    tickets,
    secuenciaTicket: tickets.length + 1,
    secuenciaBitacora: 1,
  };
}

/** Genera el siguiente código correlativo de ticket (`TKT-000N`). */
export function siguienteCodigoTicket(base: MockDb): string {
  const codigo = generarCodigoTicket(base.secuenciaTicket);
  base.secuenciaTicket += 1;
  return codigo;
}

/** Genera el siguiente identificador de una entrada de bitácora. */
export function siguienteIdBitacora(base: MockDb): string {
  const id = `bit-${String(base.secuenciaBitacora).padStart(4, '0')}`;
  base.secuenciaBitacora += 1;
  return id;
}

/** Genera un identificador para una entidad nueva de un catálogo o usuario. */
export function nuevoId(prefijo: string): string {
  return `${prefijo}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

/** Busca un usuario por su identificador. */
export function buscarUsuarioPorId(base: MockDb, id: string): UsuarioMock | undefined {
  return base.usuarios.find((usuario) => usuario.id === id);
}

/** Busca un usuario por su correo (sin distinguir mayúsculas). */
export function buscarUsuarioPorCorreo(base: MockDb, correo: string): UsuarioMock | undefined {
  const normalizado = correo.trim().toLowerCase();
  return base.usuarios.find((usuario) => usuario.correo.toLowerCase() === normalizado);
}

/** Busca un ticket por su identificador. */
export function buscarTicket(base: MockDb, id: string): Ticket | undefined {
  return base.tickets.find((ticket) => ticket.id === id);
}

/** Busca un ticket por su código correlativo. */
export function buscarTicketPorCodigo(base: MockDb, codigo: string): Ticket | undefined {
  return base.tickets.find((ticket) => ticket.codigo === codigo);
}

/** Busca una categoría por su identificador. */
export function buscarCategoria(base: MockDb, id: string): Categoria | undefined {
  return base.categorias.find((categoria) => categoria.id === id);
}

/** Busca una prioridad por su identificador. */
export function buscarPrioridad(base: MockDb, id: string): Prioridad | undefined {
  return base.prioridades.find((prioridad) => prioridad.id === id);
}

/** Busca un estado por su identificador. */
export function buscarEstado(base: MockDb, id: string): Estado | undefined {
  return base.estados.find((estado) => estado.id === id);
}

/** Busca un estado por su nombre. */
export function buscarEstadoPorNombre(base: MockDb, nombre: string): Estado | undefined {
  return base.estados.find((estado) => estado.nombre === nombre);
}

/** Busca un rol por su identificador o por su nombre. */
export function buscarRol(base: MockDb, idONombre: string): Rol | undefined {
  return base.roles.find(
    (rol) => rol.id === idONombre || rol.nombre.toLowerCase() === idONombre.trim().toLowerCase(),
  );
}

/**
 * Registra una entrada en la bitácora del ticket (CP-009).
 *
 * Cada intervención (asignación, cambio de estado, comentario o reapertura)
 * queda anotada con su **autor**, su **fecha** y su **hora**, formando la
 * línea de tiempo auditable del ticket.
 */
export function registrarBitacora(
  base: MockDb,
  ticket: Ticket,
  autor: UsuarioResumen,
  tipo: TipoBitacora,
  comentario: string,
  fechaHora: string = new Date().toISOString(),
  imagen?: ImagenBitacora,
): Bitacora {
  const entrada: Bitacora = {
    id: siguienteIdBitacora(base),
    autor,
    fechaHora,
    tipo,
    comentario,
    ...(imagen ? { imagen } : {}),
  };

  ticket.bitacora = [...(ticket.bitacora ?? []), entrada];
  ticket.actualizadoEn = fechaHora;

  return entrada;
}
