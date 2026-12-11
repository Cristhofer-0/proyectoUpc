/**
 * Enrutador del backend simulado.
 *
 * Resuelve **método + ruta** a un manejador y aplica las reglas de negocio
 * sobre la base de datos en memoria. Reproduce el contrato REST definido en el
 * §3.5 del plan:
 *
 * - **Éxito**: `{ data, message }` con el código HTTP correspondiente
 *   (200 / 201).
 * - **Error**: `ApiHttpError`, que travelan con la forma
 *   `{ status, message, errors? }` (Tabla 3 del §5.1.3 del enunciado).
 *
 * El módulo no depende de Angular más allá de los tipos de `HttpRequest` y
 * `HttpParams`, de modo que se puede probar sin levantar la aplicación.
 */

import { HttpParams, HttpRequest } from '@angular/common/http';
import { ImagenBitacora, TipoBitacora } from '../../shared/models/bitacora';
import { Categoria, Estado, Prioridad } from '../../shared/models/catalogo';
import { Ticket, TicketResumen } from '../../shared/models/ticket';
import { Usuario, UsuarioResumen } from '../../shared/models/usuario';
import { ApiHttpError } from '../http/api-error';
import {
  buscarCategoria,
  buscarEstado,
  buscarEstadoPorNombre,
  buscarPrioridad,
  buscarRol,
  buscarTicket,
  buscarUsuarioPorCorreo,
  buscarUsuarioPorId,
  MockDb,
  nuevoId,
  obtenerDb,
  registrarBitacora,
  siguienteCodigoTicket,
  UsuarioMock,
} from './mock-db';
import { nombreCompleto, nombreMostrado } from './mock-seed';
import {
  calcularIndicadores,
  enriquecerTicket,
  esEstadoTicket,
  mensajeTransicionInvalida,
  ordenarBitacora,
  puedeAdministrarCatalogos,
  puedeAdministrarUsuarios,
  puedeAsignarTicket,
  puedeCambiarEstado,
  puedeComentar,
  puedeCrearTicket,
  puedeReabrir,
  puedeReabrirTicket,
  puedeTransicionar,
  puedeVerIndicadores,
  puedeVerTicket,
  puedeVerTodos,
  transicionesParaRol,
} from './mock-rules';

/** Prefijo de los tokens emitidos por el mock. */
export const PREFIJO_TOKEN = 'mock-token-';

/** Contexto que recibe cada manejador de ruta. */
export interface ContextoMock {
  /** Petición original (para leer cuerpo, cabecera y query). */
  req: HttpRequest<unknown>;
  /** Parámetros de ruta capturados (`:id`). */
  params: Record<string, string>;
  /** Parámetros de consulta (`page`, `size`, `sort`, filtros…). */
  query: HttpParams;
  /** Cuerpo de la petición ya parseado. */
  cuerpo: Record<string, unknown>;
  /** Usuario autenticado; `null` en las rutas públicas. */
  usuario: UsuarioMock | null;
}

/** Respuesta del mock: código HTTP, payload y mensaje. */
export interface RespuestaMock {
  /** Código HTTP de la respuesta. */
  status: number;
  /** Payload que viaja dentro del sobre `{ data, message }`. */
  data: unknown;
  /** Mensaje de confirmación para el usuario. */
  message?: string;
}

/** Manejador de una ruta del mock. */
export type ManejadorMock = (ctx: ContextoMock) => RespuestaMock;

/** Definición de una ruta del mock. */
interface RutaMock {
  metodo: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  patron: string;
  manejador: ManejadorMock;
  /** `true` si la ruta no exige token (sólo el login). */
  publica?: boolean;
}

/**
 * Tabla de rutas del backend simulado.
 *
 * Reproduce los 14 endpoints del contrato (§3.5 del plan) más un endpoint
 * auxiliar de catálogo de roles (`GET /api/roles`) que necesita la pantalla
 * de administración de usuarios (HU-011).
 */
const RUTAS: RutaMock[] = [
  { metodo: 'POST', patron: '/auth/login', manejador: login, publica: true },

  { metodo: 'GET', patron: '/tickets', manejador: listarTickets },
  { metodo: 'POST', patron: '/tickets', manejador: crearTicket },
  { metodo: 'GET', patron: '/tickets/:id', manejador: verTicket },
  { metodo: 'PUT', patron: '/tickets/:id/asignacion', manejador: asignarTicket },
  { metodo: 'PATCH', patron: '/tickets/:id/estado', manejador: cambiarEstado },
  { metodo: 'GET', patron: '/tickets/:id/bitacora', manejador: leerBitacora },
  { metodo: 'POST', patron: '/tickets/:id/bitacora', manejador: agregarBitacora },
  { metodo: 'POST', patron: '/tickets/:id/reapertura', manejador: reabrirTicket },

  { metodo: 'GET', patron: '/categorias', manejador: listarCategorias },
  { metodo: 'POST', patron: '/categorias', manejador: crearCategoria },
  { metodo: 'GET', patron: '/categorias/:id', manejador: verCategoria },
  { metodo: 'PUT', patron: '/categorias/:id', manejador: actualizarCategoria },
  { metodo: 'DELETE', patron: '/categorias/:id', manejador: eliminarCategoria },

  { metodo: 'GET', patron: '/prioridades', manejador: listarPrioridades },
  { metodo: 'POST', patron: '/prioridades', manejador: crearPrioridad },
  { metodo: 'GET', patron: '/prioridades/:id', manejador: verPrioridad },
  { metodo: 'PUT', patron: '/prioridades/:id', manejador: actualizarPrioridad },
  { metodo: 'DELETE', patron: '/prioridades/:id', manejador: eliminarPrioridad },

  { metodo: 'GET', patron: '/estados', manejador: listarEstados },
  { metodo: 'POST', patron: '/estados', manejador: crearEstado },
  { metodo: 'GET', patron: '/estados/:id', manejador: verEstado },
  { metodo: 'PUT', patron: '/estados/:id', manejador: actualizarEstado },
  { metodo: 'DELETE', patron: '/estados/:id', manejador: eliminarEstado },

  { metodo: 'GET', patron: '/usuarios', manejador: listarUsuarios },
  { metodo: 'POST', patron: '/usuarios', manejador: crearUsuario },
  { metodo: 'GET', patron: '/usuarios/:id', manejador: verUsuario },
  { metodo: 'PUT', patron: '/usuarios/:id', manejador: actualizarUsuario },
  { metodo: 'DELETE', patron: '/usuarios/:id', manejador: eliminarUsuario },

  { metodo: 'GET', patron: '/roles', manejador: listarRoles },

  { metodo: 'GET', patron: '/reportes/indicadores', manejador: obtenerIndicadores },
];

/**
 * Ejecuta la petición contra el backend simulado.
 *
 * @param req Petición HTTP original.
 * @param usuario Usuario autenticado (o `null` si no hay token válido).
 * @throws {ApiHttpError} Con el código HTTP y el mensaje de la regla incumplida.
 */
export function ejecutarMock(
  req: HttpRequest<unknown>,
  usuario: UsuarioMock | null,
): RespuestaMock {
  const ruta = normalizarRuta(req.url);
  const encontrada = resolverRuta(req.method, ruta);

  if (!encontrada) {
    throw new ApiHttpError(404, `No existe el recurso ${req.method} ${ruta}.`);
  }

  if (!encontrada.publica && !usuario) {
    throw new ApiHttpError(401, 'Token ausente o inválido. Inicia sesión nuevamente.');
  }

  const ctx: ContextoMock = {
    req,
    params: encontrada.params,
    query: req.params,
    cuerpo: cuerpoComoRegistro(req.body),
    usuario,
  };

  return encontrada.manejador(ctx);
}

/**
 * Resuelve el token emitido por el mock y devuelve el usuario asociado.
 *
 * El token tiene el formato `mock-token-<idUsuario>`. Un token que no
 * corresponde a ningún usuario activo se considera inválido (401).
 */
export function resolverUsuario(base: MockDb, token: string | null): UsuarioMock | null {
  if (!token || !token.startsWith(PREFIJO_TOKEN)) {
    return null;
  }

  const id = token.slice(PREFIJO_TOKEN.length);
  const usuario = buscarUsuarioPorId(base, id);

  return usuario && usuario.activo ? usuario : null;
}

/** Extrae el token de la cabecera `Authorization: Bearer <token>`. */
export function extraerToken(req: HttpRequest<unknown>): string | null {
  const cabecera = req.headers.get('Authorization');

  if (!cabecera || !cabecera.toLowerCase().startsWith('bearer ')) {
    return null;
  }

  const token = cabecera.slice(7).trim();
  return token.length > 0 ? token : null;
}

/** Quita la query string y la barra final de una ruta. */
function normalizarRuta(url: string): string {
  const sinQuery = url.split('?')[0];
  const sinPrefijo = sinQuery.startsWith('/api') ? sinQuery.slice(4) : sinQuery;

  if (sinPrefijo.length === 0) {
    return '/';
  }

  return sinPrefijo.endsWith('/') ? sinPrefijo.slice(0, -1) : sinPrefijo;
}

/**
 * Busca la ruta que corresponde al método y al patrón solicitados.
 *
 * Devuelve `null` cuando no hay ninguna coincidencia (el mock responde 404).
 */
function resolverRuta(
  metodo: string,
  ruta: string,
): { manejador: ManejadorMock; params: Record<string, string>; publica: boolean } | null {
  for (const definicion of RUTAS) {
    if (definicion.metodo !== metodo.toUpperCase()) {
      continue;
    }

    const params = coincidirPatron(definicion.patron, ruta);

    if (params) {
      return { manejador: definicion.manejador, params, publica: definicion.publica === true };
    }
  }

  return null;
}

/** Compara el patrón de una ruta con la ruta solicitada y captura los parámetros. */
function coincidirPatron(patron: string, ruta: string): Record<string, string> | null {
  const segmentosPatron = patron.split('/');
  const segmentosRuta = ruta.split('/');

  if (segmentosPatron.length !== segmentosRuta.length) {
    return null;
  }

  const params: Record<string, string> = {};

  for (let indice = 0; indice < segmentosPatron.length; indice += 1) {
    const esperado = segmentosPatron[indice];
    const recibido = segmentosRuta[indice];

    if (esperado.startsWith(':')) {
      params[esperado.slice(1)] = decodeURIComponent(recibido);
      continue;
    }

    if (esperado !== recibido) {
      return null;
    }
  }

  return params;
}

/* ------------------------------------------------------------------------- */
/* Autenticación                                                              */
/* ------------------------------------------------------------------------- */

/** `POST /api/auth/login` — valida las credenciales contra los usuarios semilla. */
function login(ctx: ContextoMock): RespuestaMock {
  const correo = leerTexto(ctx.cuerpo['email']).trim().toLowerCase();
  const password = leerTexto(ctx.cuerpo['password']);

  if (!correo || !password) {
    throw new ApiHttpError(400, 'El correo y la contraseña son obligatorios.', {
      ...(correo ? {} : { email: 'El correo es obligatorio.' }),
      ...(password ? {} : { password: 'La contraseña es obligatoria.' }),
    });
  }

  const base = obtenerDb();
  const usuario = buscarUsuarioPorCorreo(base, correo);

  if (!usuario || usuario.password !== password || !usuario.activo) {
    throw new ApiHttpError(401, 'Las credenciales no son correctas.');
  }

  return {
    status: 200,
    data: {
      token: `${PREFIJO_TOKEN}${usuario.id}`,
      user: {
        id: usuario.id,
        email: usuario.correo,
        fullName: nombreCompleto(usuario),
        roles: [usuario.rol],
      },
    },
    message: `Bienvenido(a), ${nombreCompleto(usuario)}.`,
  };
}

/* ------------------------------------------------------------------------- */
/* Tickets                                                                    */
/* ------------------------------------------------------------------------- */

/** `GET /api/tickets` — listado con filtros, ordenamiento y paginación (CP-014). */
function listarTickets(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;

  let tickets = base.tickets.filter((ticket) => puedeVerTicket(usuario.rol, usuario.id, ticket));

  const estado = ctx.query.get('estado');
  if (estado) {
    tickets = tickets.filter((ticket) => ticket.estado === estado);
  }

  const prioridad = ctx.query.get('prioridad');
  if (prioridad) {
    tickets = tickets.filter(
      (ticket) =>
        ticket.prioridad.id === prioridad ||
        ticket.prioridad.nombre.toLowerCase() === prioridad.toLowerCase(),
    );
  }

  const tecnicoId = ctx.query.get('tecnicoId');
  if (tecnicoId) {
    tickets = tickets.filter((ticket) => ticket.tecnico?.id === tecnicoId);
  }

  const desde = ctx.query.get('desde');
  if (desde) {
    const limite = Date.parse(desde);
    tickets = tickets.filter((ticket) => Date.parse(ticket.creadoEn) >= limite);
  }

  const hasta = ctx.query.get('hasta');
  if (hasta) {
    const limite = Date.parse(hasta) + 86_399_999;
    tickets = tickets.filter((ticket) => Date.parse(ticket.creadoEn) <= limite);
  }

  tickets = ordenarTickets(tickets, ctx.query.get('sort'));

  const page = Math.max(0, leerEntero(ctx.query.get('page'), 0));
  const size = Math.max(1, leerEntero(ctx.query.get('size'), 10));
  const total = tickets.length;
  const totalPages = size > 0 ? Math.ceil(total / size) : 0;
  const contenido = tickets
    .slice(page * size, page * size + size)
    .map((ticket) => aResumen(ticket));

  return {
    status: 200,
    data: { content: contenido, page, size, total, totalPages },
    message: `Se encontraron ${total} ticket(s).`,
  };
}

/** `POST /api/tickets` — registra un ticket nuevo con código correlativo (CP-006). */
function crearTicket(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;

  if (!puedeCrearTicket(usuario.rol)) {
    throw new ApiHttpError(403, 'Sólo el rol Solicitante puede registrar tickets.');
  }

  const titulo = leerTexto(ctx.cuerpo['titulo']).trim();
  const descripcion = leerTexto(ctx.cuerpo['descripcion']).trim();
  const categoriaId = leerTexto(ctx.cuerpo['categoriaId']).trim();
  const prioridadId = leerTexto(ctx.cuerpo['prioridadId']).trim();

  const errores: Record<string, string> = {};

  if (!titulo) {
    errores['titulo'] = 'El título es obligatorio.';
  }

  if (!descripcion) {
    errores['descripcion'] = 'La descripción es obligatoria.';
  }

  const categoria = buscarCategoria(base, categoriaId);
  if (!categoria) {
    errores['categoriaId'] = 'Selecciona una categoría válida.';
  }

  const prioridad = buscarPrioridad(base, prioridadId);
  if (!prioridad) {
    errores['prioridadId'] = 'Selecciona una prioridad válida.';
  }

  if (Object.keys(errores).length > 0) {
    throw new ApiHttpError(400, 'Revisa los datos del ticket.', errores);
  }

  const codigo = siguienteCodigoTicket(base);
  const ahora = new Date().toISOString();

  const ticket: Ticket = {
    id: nuevoId('tkt'),
    codigo,
    titulo,
    descripcion,
    estado: 'Nuevo',
    estadoId: buscarEstadoPorNombre(base, 'Nuevo')?.id ?? 'est-001',
    categoria: { id: categoria?.id ?? '', nombre: categoria?.nombre ?? '' },
    prioridad: {
      id: prioridad?.id ?? '',
      nombre: prioridad?.nombre ?? '',
      slaHoras: prioridad?.slaHoras ?? 24,
    },
    solicitante: resumen(usuario),
    tecnico: null,
    fechaAsignacion: null,
    fechaResolucion: null,
    slaHoras: prioridad?.slaHoras ?? 24,
    slaVencido: false,
    horasRestantesSla: prioridad?.slaHoras ?? 24,
    creadoEn: ahora,
    actualizadoEn: ahora,
    bitacora: [],
  };

  base.tickets.push(ticket);

  return {
    status: 201,
    data: { id: ticket.id, codigo: ticket.codigo, estado: ticket.estado },
    message: `Ticket ${ticket.codigo} registrado correctamente.`,
  };
}

/** `GET /api/tickets/{id}` — detalle con bitácora y transiciones permitidas (CP-017). */
function verTicket(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;
  const ticket = exigirTicket(base, ctx.params['id']);

  exigirPermisoDeLectura(usuario, ticket);

  return {
    status: 200,
    data: {
      ...enriquecerTicket(ticket),
      bitacora: ordenarBitacora(ticket.bitacora ?? []),
      transicionesPermitidas: transicionesParaRol(ticket.estado, usuario.rol),
    },
    message: `Ticket ${ticket.codigo}.`,
  };
}

/** `PUT /api/tickets/{id}/asignacion` — asigna un técnico (CP-007). */
function asignarTicket(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;

  if (!puedeAsignarTicket(usuario.rol)) {
    throw new ApiHttpError(403, 'Sólo el coordinador puede asignar tickets a un técnico.');
  }

  const ticket = exigirTicket(base, ctx.params['id']);
  const tecnicoId = leerTexto(ctx.cuerpo['tecnicoId']).trim();
  const tecnico = buscarUsuarioPorId(base, tecnicoId);

  if (!tecnico || !tecnico.activo) {
    throw new ApiHttpError(404, 'El técnico indicado no existe.');
  }

  if (tecnico.rol !== 'TECNICO') {
    throw new ApiHttpError(400, 'El usuario indicado no tiene el rol Técnico.', {
      tecnicoId: 'Selecciona un usuario con el rol Técnico.',
    });
  }

  const ahora = new Date().toISOString();
  const anterior = ticket.tecnico?.nombre ?? null;

  ticket.tecnico = resumen(tecnico);
  ticket.fechaAsignacion = ahora;

  registrarBitacora(
    base,
    ticket,
    resumen(usuario),
    'ASIGNACION',
    anterior
      ? `Ticket reasignado de ${anterior} a ${nombreCompleto(tecnico)}.`
      : `Ticket asignado al técnico ${nombreCompleto(tecnico)}.`,
    ahora,
  );

  return {
    status: 200,
    data: enriquecerTicket(ticket),
    message: `Ticket ${ticket.codigo} asignado a ${nombreCompleto(tecnico)}.`,
  };
}

/** `PATCH /api/tickets/{id}/estado` — aplica la transición o responde 409 (CP-015). */
function cambiarEstado(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;
  const ticket = exigirTicket(base, ctx.params['id']);

  exigirPermisoDeLectura(usuario, ticket);

  if (!puedeCambiarEstado(usuario.rol)) {
    throw new ApiHttpError(403, 'Tu rol no tiene permiso para cambiar el estado de los tickets.');
  }

  const estadoId = leerTexto(ctx.cuerpo['estadoId']).trim();
  const comentario = leerTexto(ctx.cuerpo['comentario']).trim();
  const estado = buscarEstado(base, estadoId) ?? buscarEstadoPorNombre(base, estadoId);

  if (!estado) {
    throw new ApiHttpError(404, 'El estado indicado no existe.');
  }

  if (!esEstadoTicket(estado.nombre)) {
    throw new ApiHttpError(400, `El estado «${estado.nombre}» no pertenece al flujo de SIGET.`);
  }

  const anterior = ticket.estado;

  if (!puedeTransicionar(anterior, estado.nombre)) {
    throw new ApiHttpError(409, mensajeTransicionInvalida(anterior, estado.nombre));
  }

  const ahora = new Date().toISOString();

  ticket.estado = estado.nombre;
  ticket.estadoId = estado.id;
  ticket.fechaResolucion = estado.nombre === 'Resuelto' ? ahora : ticket.fechaResolucion;

  registrarBitacora(
    base,
    ticket,
    resumen(usuario),
    'CAMBIO_ESTADO',
    comentario || `Estado actualizado de «${anterior}» a «${estado.nombre}».`,
    ahora,
  );

  return {
    status: 200,
    data: enriquecerTicket(ticket),
    message: `Ticket ${ticket.codigo}: estado actualizado de «${anterior}» a «${estado.nombre}».`,
  };
}

/** `GET /api/tickets/{id}/bitacora` — historial cronológico del ticket (CP-017). */
function leerBitacora(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;
  const ticket = exigirTicket(base, ctx.params['id']);

  exigirPermisoDeLectura(usuario, ticket);

  const entradas = ordenarBitacora(ticket.bitacora ?? []);

  return {
    status: 200,
    data: entradas,
    message: `${entradas.length} intervención(es) registrada(s).`,
  };
}

/** `POST /api/tickets/{id}/bitacora` — registra un comentario (CP-009). */
function agregarBitacora(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;
  const ticket = exigirTicket(base, ctx.params['id']);

  exigirPermisoDeLectura(usuario, ticket);

  if (!puedeComentar(usuario.rol)) {
    throw new ApiHttpError(403, 'Tu rol no tiene permiso para comentar en la bitácora.');
  }

  const comentario = leerTexto(ctx.cuerpo['comentario']).trim();

  if (!comentario) {
    throw new ApiHttpError(400, 'El comentario no puede estar vacío.', {
      comentario: 'Escribe el avance que quieres registrar.',
    });
  }

  const tipo = leerTexto(ctx.cuerpo['tipo']).trim() as TipoBitacora;

  if (tipo && !['COMENTARIO', 'ASIGNACION', 'CAMBIO_ESTADO', 'REAPERTURA'].includes(tipo)) {
    throw new ApiHttpError(400, 'El tipo de entrada no es válido.', {
      tipo: 'Usa un tipo de entrada válido.',
    });
  }

  const imagenCruda = ctx.cuerpo['imagen'] as Partial<ImagenBitacora> | undefined;
  const imagen: ImagenBitacora | undefined =
    imagenCruda &&
    typeof imagenCruda.url === 'string' &&
    imagenCruda.url.trim() &&
    typeof imagenCruda.nombre === 'string' &&
    imagenCruda.nombre.trim()
      ? { url: imagenCruda.url.trim(), nombre: imagenCruda.nombre.trim() }
      : undefined;

  const entrada = registrarBitacora(
    base,
    ticket,
    resumen(usuario),
    'COMENTARIO',
    comentario,
    undefined,
    imagen,
  );

  return {
    status: 201,
    data: entrada,
    message: 'Comentario registrado en la bitácora.',
  };
}

/** `POST /api/tickets/{id}/reapertura` — reabre un ticket resuelto o cerrado (CP-008). */
function reabrirTicket(ctx: ContextoMock): RespuestaMock {
  const base = obtenerDb();
  const usuario = ctx.usuario as UsuarioMock;
  const ticket = exigirTicket(base, ctx.params['id']);

  if (!puedeReabrirTicket(usuario.rol)) {
    throw new ApiHttpError(403, 'Sólo el solicitante puede reabrir un ticket.');
  }

  if (ticket.solicitante.id !== usuario.id) {
    throw new ApiHttpError(403, 'Sólo puedes reabrir los tickets que registraste.');
  }

  if (!puedeReabrir(ticket.estado)) {
    throw new ApiHttpError(
      409,
      `No se puede reabrir un ticket en estado «${ticket.estado}». La reapertura sólo aplica a tickets resueltos o cerrados.`,
    );
  }

  const motivo = leerTexto(ctx.cuerpo['motivo']).trim();

  if (!motivo) {
    throw new ApiHttpError(400, 'Indica el motivo de la reapertura.', {
      motivo: 'El motivo de la reapertura es obligatorio.',
    });
  }

  const ahora = new Date().toISOString();
  const anterior = ticket.estado;

  ticket.estado = 'Reabierto';
  ticket.estadoId = buscarEstadoPorNombre(base, 'Reabierto')?.id ?? 'est-007';
  ticket.fechaResolucion = null;

  registrarBitacora(base, ticket, resumen(usuario), 'REAPERTURA', motivo, ahora);

  return {
    status: 200,
    data: enriquecerTicket(ticket),
    message: `Ticket ${ticket.codigo} reabierto desde «${anterior}».`,
  };
}

/* ------------------------------------------------------------------------- */
/* Catálogos                                                                  */
/* ------------------------------------------------------------------------- */

/** `GET /api/categorias` */
function listarCategorias(ctx: ContextoMock): RespuestaMock {
  return listarCatalogo(obtenerDb().categorias, 'categorías');
}

/** `POST /api/categorias` */
function crearCategoria(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();

  const nombre = leerTexto(ctx.cuerpo['nombre']).trim();

  if (!nombre) {
    throw new ApiHttpError(400, 'Revisa los datos de la categoría.', {
      nombre: 'El nombre es obligatorio.',
    });
  }

  if (
    base.categorias.some((categoria) => categoria.nombre.toLowerCase() === nombre.toLowerCase())
  ) {
    throw new ApiHttpError(409, `Ya existe una categoría con el nombre «${nombre}».`);
  }

  const categoria: Categoria = {
    id: nuevoId('cat'),
    nombre,
    descripcion: leerTexto(ctx.cuerpo['descripcion']).trim() || undefined,
    activo: ctx.cuerpo['activo'] === undefined ? true : Boolean(ctx.cuerpo['activo']),
  };

  base.categorias.push(categoria);

  return { status: 201, data: categoria, message: `Categoría «${categoria.nombre}» creada.` };
}

/** `GET /api/categorias/{id}` */
function verCategoria(ctx: ContextoMock): RespuestaMock {
  const categoria = buscarCategoria(obtenerDb(), ctx.params['id']);

  if (!categoria) {
    throw new ApiHttpError(404, 'La categoría no existe.');
  }

  return { status: 200, data: categoria, message: `Categoría «${categoria.nombre}».` };
}

/** `PUT /api/categorias/{id}` */
function actualizarCategoria(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const categoria = buscarCategoria(base, ctx.params['id']);

  if (!categoria) {
    throw new ApiHttpError(404, 'La categoría no existe.');
  }

  const nombre = leerTexto(ctx.cuerpo['nombre']).trim() || categoria.nombre;

  if (
    base.categorias.some(
      (otra) => otra.id !== categoria.id && otra.nombre.toLowerCase() === nombre.toLowerCase(),
    )
  ) {
    throw new ApiHttpError(409, `Ya existe una categoría con el nombre «${nombre}».`);
  }

  categoria.nombre = nombre;
  categoria.descripcion = leerTexto(ctx.cuerpo['descripcion']).trim() || categoria.descripcion;
  categoria.activo =
    ctx.cuerpo['activo'] === undefined ? categoria.activo : Boolean(ctx.cuerpo['activo']);

  return { status: 200, data: categoria, message: `Categoría «${categoria.nombre}» actualizada.` };
}

/** `DELETE /api/categorias/{id}` */
function eliminarCategoria(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const indice = base.categorias.findIndex((categoria) => categoria.id === ctx.params['id']);

  if (indice < 0) {
    throw new ApiHttpError(404, 'La categoría no existe.');
  }

  const [eliminada] = base.categorias.splice(indice, 1);

  return { status: 200, data: eliminada, message: `Categoría «${eliminada.nombre}» eliminada.` };
}

/** `GET /api/prioridades` */
function listarPrioridades(ctx: ContextoMock): RespuestaMock {
  return listarCatalogo(obtenerDb().prioridades, 'prioridades');
}

/** `POST /api/prioridades` */
function crearPrioridad(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();

  const nombre = leerTexto(ctx.cuerpo['nombre']).trim();
  const slaHoras = leerEntero(ctx.cuerpo['slaHoras'], 0);
  const errores: Record<string, string> = {};

  if (!nombre) {
    errores['nombre'] = 'El nombre es obligatorio.';
  }

  if (slaHoras <= 0) {
    errores['slaHoras'] = 'El SLA debe ser mayor que cero horas.';
  }

  if (Object.keys(errores).length > 0) {
    throw new ApiHttpError(400, 'Revisa los datos de la prioridad.', errores);
  }

  if (
    base.prioridades.some((prioridad) => prioridad.nombre.toLowerCase() === nombre.toLowerCase())
  ) {
    throw new ApiHttpError(409, `Ya existe una prioridad con el nombre «${nombre}».`);
  }

  const prioridad: Prioridad = {
    id: nuevoId('pri'),
    nombre,
    descripcion: leerTexto(ctx.cuerpo['descripcion']).trim() || undefined,
    activo: ctx.cuerpo['activo'] === undefined ? true : Boolean(ctx.cuerpo['activo']),
    slaHoras,
  };

  base.prioridades.push(prioridad);

  return { status: 201, data: prioridad, message: `Prioridad «${prioridad.nombre}» creada.` };
}

/** `GET /api/prioridades/{id}` */
function verPrioridad(ctx: ContextoMock): RespuestaMock {
  const prioridad = buscarPrioridad(obtenerDb(), ctx.params['id']);

  if (!prioridad) {
    throw new ApiHttpError(404, 'La prioridad no existe.');
  }

  return { status: 200, data: prioridad, message: `Prioridad «${prioridad.nombre}».` };
}

/** `PUT /api/prioridades/{id}` */
function actualizarPrioridad(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const prioridad = buscarPrioridad(base, ctx.params['id']);

  if (!prioridad) {
    throw new ApiHttpError(404, 'La prioridad no existe.');
  }

  const nombre = leerTexto(ctx.cuerpo['nombre']).trim() || prioridad.nombre;
  const slaHoras =
    ctx.cuerpo['slaHoras'] === undefined
      ? prioridad.slaHoras
      : leerEntero(ctx.cuerpo['slaHoras'], 0);

  if (slaHoras <= 0) {
    throw new ApiHttpError(400, 'Revisa los datos de la prioridad.', {
      slaHoras: 'El SLA debe ser mayor que cero horas.',
    });
  }

  if (
    base.prioridades.some(
      (otra) => otra.id !== prioridad.id && otra.nombre.toLowerCase() === nombre.toLowerCase(),
    )
  ) {
    throw new ApiHttpError(409, `Ya existe una prioridad con el nombre «${nombre}».`);
  }

  prioridad.nombre = nombre;
  prioridad.slaHoras = slaHoras;
  prioridad.descripcion = leerTexto(ctx.cuerpo['descripcion']).trim() || prioridad.descripcion;
  prioridad.activo =
    ctx.cuerpo['activo'] === undefined ? prioridad.activo : Boolean(ctx.cuerpo['activo']);

  return { status: 200, data: prioridad, message: `Prioridad «${prioridad.nombre}» actualizada.` };
}

/** `DELETE /api/prioridades/{id}` */
function eliminarPrioridad(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const indice = base.prioridades.findIndex((prioridad) => prioridad.id === ctx.params['id']);

  if (indice < 0) {
    throw new ApiHttpError(404, 'La prioridad no existe.');
  }

  const [eliminada] = base.prioridades.splice(indice, 1);

  return { status: 200, data: eliminada, message: `Prioridad «${eliminada.nombre}» eliminada.` };
}

/** `GET /api/estados` */
function listarEstados(ctx: ContextoMock): RespuestaMock {
  return listarCatalogo(obtenerDb().estados, 'estados');
}

/** `POST /api/estados` */
function crearEstado(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();

  const nombre = leerTexto(ctx.cuerpo['nombre']).trim();
  const orden = leerEntero(ctx.cuerpo['orden'], 0);
  const errores: Record<string, string> = {};

  if (!nombre) {
    errores['nombre'] = 'El nombre es obligatorio.';
  }

  if (orden <= 0) {
    errores['orden'] = 'El orden debe ser un número entero mayor que cero.';
  }

  if (Object.keys(errores).length > 0) {
    throw new ApiHttpError(400, 'Revisa los datos del estado.', errores);
  }

  if (base.estados.some((estado) => estado.nombre.toLowerCase() === nombre.toLowerCase())) {
    throw new ApiHttpError(409, `Ya existe un estado con el nombre «${nombre}».`);
  }

  const estado: Estado = {
    id: nuevoId('est'),
    nombre,
    descripcion: leerTexto(ctx.cuerpo['descripcion']).trim() || undefined,
    activo: ctx.cuerpo['activo'] === undefined ? true : Boolean(ctx.cuerpo['activo']),
    orden,
    esFinal: Boolean(ctx.cuerpo['esFinal']),
  };

  base.estados.push(estado);

  return { status: 201, data: estado, message: `Estado «${estado.nombre}» creado.` };
}

/** `GET /api/estados/{id}` */
function verEstado(ctx: ContextoMock): RespuestaMock {
  const estado = buscarEstado(obtenerDb(), ctx.params['id']);

  if (!estado) {
    throw new ApiHttpError(404, 'El estado no existe.');
  }

  return { status: 200, data: estado, message: `Estado «${estado.nombre}».` };
}

/** `PUT /api/estados/{id}` */
function actualizarEstado(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const estado = buscarEstado(base, ctx.params['id']);

  if (!estado) {
    throw new ApiHttpError(404, 'El estado no existe.');
  }

  const nombre = leerTexto(ctx.cuerpo['nombre']).trim() || estado.nombre;
  const orden =
    ctx.cuerpo['orden'] === undefined ? estado.orden : leerEntero(ctx.cuerpo['orden'], 0);

  if (orden <= 0) {
    throw new ApiHttpError(400, 'Revisa los datos del estado.', {
      orden: 'El orden debe ser un número entero mayor que cero.',
    });
  }

  if (
    base.estados.some(
      (otro) => otro.id !== estado.id && otro.nombre.toLowerCase() === nombre.toLowerCase(),
    )
  ) {
    throw new ApiHttpError(409, `Ya existe un estado con el nombre «${nombre}».`);
  }

  estado.nombre = nombre;
  estado.orden = orden;
  estado.descripcion = leerTexto(ctx.cuerpo['descripcion']).trim() || estado.descripcion;
  estado.activo =
    ctx.cuerpo['activo'] === undefined ? estado.activo : Boolean(ctx.cuerpo['activo']);
  estado.esFinal =
    ctx.cuerpo['esFinal'] === undefined ? estado.esFinal : Boolean(ctx.cuerpo['esFinal']);

  return { status: 200, data: estado, message: `Estado «${estado.nombre}» actualizado.` };
}

/** `DELETE /api/estados/{id}` */
function eliminarEstado(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const indice = base.estados.findIndex((estado) => estado.id === ctx.params['id']);

  if (indice < 0) {
    throw new ApiHttpError(404, 'El estado no existe.');
  }

  const [eliminado] = base.estados.splice(indice, 1);

  return { status: 200, data: eliminado, message: `Estado «${eliminado.nombre}» eliminado.` };
}

/* ------------------------------------------------------------------------- */
/* Usuarios                                                                   */
/* ------------------------------------------------------------------------- */

/**
 * `GET /api/usuarios`
 *
 * Lo pueden consultar el coordinador y el administrador: el coordinador lo
 * necesita para poblar el diálogo de asignación de tickets (HU-005).
 */
function listarUsuarios(ctx: ContextoMock): RespuestaMock {
  const usuario = ctx.usuario as UsuarioMock;

  if (!puedeVerTodos(usuario.rol) && usuario.rol !== 'TECNICO') {
    throw new ApiHttpError(
      403,
      'Tu rol no tiene permiso para consultar el directorio de usuarios.',
    );
  }

  const base = obtenerDb();
  const rol = ctx.query.get('rol');
  const usuarios = base.usuarios
    .filter((item) => !rol || item.rol === rol)
    .map((item) => sinPassword(item));

  return {
    status: 200,
    data: usuarios,
    message: `${usuarios.length} usuario(s) encontrado(s).`,
  };
}

/** `POST /api/usuarios` — alta de usuario con correo único (CP-011). */
function crearUsuario(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();

  const nombres = leerTexto(ctx.cuerpo['nombres']).trim();
  const apellidos = leerTexto(ctx.cuerpo['apellidos']).trim();
  const correo = leerTexto(ctx.cuerpo['correo']).trim().toLowerCase();
  const password = leerTexto(ctx.cuerpo['password']);
  const rolId = leerTexto(ctx.cuerpo['rolId']).trim() || leerTexto(ctx.cuerpo['rol']).trim();
  const errores: Record<string, string> = {};

  if (!nombres) {
    errores['nombres'] = 'Los nombres son obligatorios.';
  }

  if (!apellidos) {
    errores['apellidos'] = 'Los apellidos son obligatorios.';
  }

  if (!correo) {
    errores['correo'] = 'El correo es obligatorio.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    errores['correo'] = 'El correo no tiene un formato válido.';
  }

  if (!password) {
    errores['password'] = 'La contraseña es obligatoria.';
  } else if (password.length < 8) {
    errores['password'] = 'La contraseña debe tener al menos 8 caracteres.';
  }

  const rol = rolId ? buscarRol(base, rolId) : undefined;

  if (!rol) {
    errores['rolId'] = 'Selecciona un rol válido.';
  }

  if (Object.keys(errores).length > 0) {
    throw new ApiHttpError(400, 'Revisa los datos del usuario.', errores);
  }

  if (buscarUsuarioPorCorreo(base, correo)) {
    throw new ApiHttpError(409, `Ya existe un usuario registrado con el correo ${correo}.`, {
      correo: 'Este correo ya está registrado.',
    });
  }

  const nuevo: UsuarioMock = {
    id: nuevoId('usr'),
    nombres,
    apellidos,
    correo,
    rol: rol?.nombre ?? 'SOLICITANTE',
    rolId: rol?.id,
    activo: ctx.cuerpo['activo'] === undefined ? true : Boolean(ctx.cuerpo['activo']),
    fechaCreacion: new Date().toISOString(),
    fechaUltimaActividad: null,
    password,
  };

  base.usuarios.push(nuevo);

  return {
    status: 201,
    data: sinPassword(nuevo),
    message: `Usuario ${nuevo.correo} creado.`,
  };
}

/** `GET /api/usuarios/{id}` */
function verUsuario(ctx: ContextoMock): RespuestaMock {
  const usuario = ctx.usuario as UsuarioMock;

  if (!puedeVerTodos(usuario.rol) && usuario.rol !== 'TECNICO') {
    throw new ApiHttpError(
      403,
      'Tu rol no tiene permiso para consultar el directorio de usuarios.',
    );
  }

  const encontrado = buscarUsuarioPorId(obtenerDb(), ctx.params['id']);

  if (!encontrado) {
    throw new ApiHttpError(404, 'El usuario no existe.');
  }

  return { status: 200, data: sinPassword(encontrado), message: `Usuario ${encontrado.correo}.` };
}

/** `PUT /api/usuarios/{id}` — edición de usuario con correo único (CP-011). */
function actualizarUsuario(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const usuario = buscarUsuarioPorId(base, ctx.params['id']);

  if (!usuario) {
    throw new ApiHttpError(404, 'El usuario no existe.');
  }

  const correo = leerTexto(ctx.cuerpo['correo']).trim().toLowerCase() || usuario.correo;
  const rolId = leerTexto(ctx.cuerpo['rolId']).trim() || leerTexto(ctx.cuerpo['rol']).trim();
  const rol = rolId ? buscarRol(base, rolId) : undefined;
  const errores: Record<string, string> = {};

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    errores['correo'] = 'El correo no tiene un formato válido.';
  }

  if (rolId && !rol) {
    errores['rolId'] = 'Selecciona un rol válido.';
  }

  if (Object.keys(errores).length > 0) {
    throw new ApiHttpError(400, 'Revisa los datos del usuario.', errores);
  }

  const duplicado = buscarUsuarioPorCorreo(base, correo);

  if (duplicado && duplicado.id !== usuario.id) {
    throw new ApiHttpError(409, `Ya existe un usuario registrado con el correo ${correo}.`, {
      correo: 'Este correo ya está registrado.',
    });
  }

  usuario.nombres = leerTexto(ctx.cuerpo['nombres']).trim() || usuario.nombres;
  usuario.apellidos = leerTexto(ctx.cuerpo['apellidos']).trim() || usuario.apellidos;
  usuario.correo = correo;

  if (rol) {
    usuario.rol = rol.nombre;
    usuario.rolId = rol.id;
  }

  if (ctx.cuerpo['activo'] !== undefined) {
    usuario.activo = Boolean(ctx.cuerpo['activo']);
  }

  const password = leerTexto(ctx.cuerpo['password']);

  if (password) {
    if (password.length < 8) {
      throw new ApiHttpError(400, 'Revisa los datos del usuario.', {
        password: 'La contraseña debe tener al menos 8 caracteres.',
      });
    }
    usuario.password = password;
  }

  return {
    status: 200,
    data: sinPassword(usuario),
    message: `Usuario ${usuario.correo} actualizado.`,
  };
}

/** `DELETE /api/usuarios/{id}` */
function eliminarUsuario(ctx: ContextoMock): RespuestaMock {
  exigirAdministrador(ctx);
  const base = obtenerDb();
  const indice = base.usuarios.findIndex((usuario) => usuario.id === ctx.params['id']);

  if (indice < 0) {
    throw new ApiHttpError(404, 'El usuario no existe.');
  }

  const [eliminado] = base.usuarios.splice(indice, 1);

  return {
    status: 200,
    data: sinPassword(eliminado),
    message: `Usuario ${eliminado.correo} eliminado.`,
  };
}

/** `GET /api/roles` — catálogo de roles (auxiliar de la administración de usuarios). */
function listarRoles(ctx: ContextoMock): RespuestaMock {
  return listarCatalogo(obtenerDb().roles, 'roles');
}

/* ------------------------------------------------------------------------- */
/* Reportes                                                                   */
/* ------------------------------------------------------------------------- */

/** `GET /api/reportes/indicadores` — tablero de gestión (CP-010 / CP-019). */
function obtenerIndicadores(ctx: ContextoMock): RespuestaMock {
  const usuario = ctx.usuario as UsuarioMock;

  if (!puedeVerIndicadores(usuario.rol)) {
    throw new ApiHttpError(
      403,
      'Sólo el coordinador y el administrador pueden consultar los indicadores.',
    );
  }

  const base = obtenerDb();
  let tickets = base.tickets;

  const desde = ctx.query.get('desde');
  if (desde) {
    const limite = Date.parse(desde);
    tickets = tickets.filter((ticket) => Date.parse(ticket.creadoEn) >= limite);
  }

  const hasta = ctx.query.get('hasta');
  if (hasta) {
    const limite = Date.parse(hasta) + 86_399_999;
    tickets = tickets.filter((ticket) => Date.parse(ticket.creadoEn) <= limite);
  }

  return {
    status: 200,
    data: calcularIndicadores(tickets),
    message: `Indicadores calculados sobre ${tickets.length} ticket(s).`,
  };
}

/* ------------------------------------------------------------------------- */
/* Utilidades                                                                 */
/* ------------------------------------------------------------------------- */

/** Devuelve el ticket o lanza el 404 correspondiente. */
function exigirTicket(base: MockDb, id: string): Ticket {
  const ticket = buscarTicket(base, id);

  if (!ticket) {
    throw new ApiHttpError(404, 'El ticket solicitado no existe.');
  }

  return ticket;
}

/**
 * Comprueba que el usuario puede ver el ticket (CP-013).
 *
 * Un solicitante que pide el ticket de otro usuario recibe un **403**.
 */
function exigirPermisoDeLectura(usuario: UsuarioMock, ticket: Ticket): void {
  if (!puedeVerTicket(usuario.rol, usuario.id, ticket)) {
    throw new ApiHttpError(403, 'No tienes permiso para consultar este ticket.');
  }
}

/** Exige el rol administrador (gestión de catálogos y usuarios). */
function exigirAdministrador(ctx: ContextoMock): void {
  const usuario = ctx.usuario as UsuarioMock;

  if (!puedeAdministrarCatalogos(usuario.rol) || !puedeAdministrarUsuarios(usuario.rol)) {
    throw new ApiHttpError(403, 'Sólo el administrador puede realizar esta operación.');
  }
}

/** Respuesta estándar de los listados de catálogo. */
function listarCatalogo<T>(items: T[], nombre: string): RespuestaMock {
  return {
    status: 200,
    data: items,
    message: `${items.length} ${nombre} en el catálogo.`,
  };
}

/** Proyección del usuario sin la contraseña (sólo existe en el mock). */
function sinPassword(usuario: UsuarioMock): Usuario {
  const { password, ...resto } = usuario;
  return resto;
}

/** Proyección ligera del usuario. */
function resumen(usuario: UsuarioMock): UsuarioResumen {
  return { id: usuario.id, nombre: nombreMostrado(usuario), rol: usuario.rol };
}

/** Proyección de listado del ticket, con el SLA recalculado en el momento de la lectura. */
function aResumen(ticket: Ticket): TicketResumen {
  const actual = enriquecerTicket(ticket);

  return {
    id: actual.id,
    codigo: actual.codigo,
    titulo: actual.titulo,
    estado: actual.estado,
    prioridad: actual.prioridad,
    tecnico: actual.tecnico,
    solicitante: actual.solicitante,
    slaHoras: actual.slaHoras,
    slaVencido: actual.slaVencido,
    creadoEn: actual.creadoEn,
    actualizadoEn: actual.actualizadoEn,
  };
}

/**
 * Ordena los tickets según el parámetro `sort`.
 *
 * Formato de Spring Data: `campo,direccion` (por ejemplo `creadoEn,desc`).
 * Si no se indica, se ordena por fecha de creación descendente (los más
 * recientes primero).
 */
function ordenarTickets(tickets: Ticket[], sort: string | null): Ticket[] {
  const [campoCrudo, direccionCruda] = (sort ?? 'creadoEn,desc').split(',');
  const campo = campoCrudo.trim();
  const direccion = direccionCruda?.trim().toLowerCase() === 'asc' ? 1 : -1;

  return [...tickets].sort((a, b) => {
    const va = valorOrden(a, campo);
    const vb = valorOrden(b, campo);

    if (va === vb) {
      return a.codigo.localeCompare(b.codigo);
    }

    return va > vb ? direccion : -direccion;
  });
}

/** Valor de un ticket para el campo de ordenamiento indicado. */
function valorOrden(ticket: Ticket, campo: string): string | number {
  switch (campo) {
    case 'codigo':
      return ticket.codigo;
    case 'titulo':
      return ticket.titulo.toLowerCase();
    case 'estado':
      return ticket.estado;
    case 'prioridad':
      return ticket.prioridad.nombre;
    case 'slaHoras':
      return ticket.slaHoras;
    case 'actualizadoEn':
      return ticket.actualizadoEn;
    case 'creadoEn':
    default:
      return ticket.creadoEn;
  }
}

/** Convierte el cuerpo de la petición en un objeto con claves. */
function cuerpoComoRegistro(cuerpo: unknown): Record<string, unknown> {
  return cuerpo && typeof cuerpo === 'object' ? (cuerpo as Record<string, unknown>) : {};
}

/** Lee un valor de texto del cuerpo de la petición. */
function leerTexto(valor: unknown): string {
  if (typeof valor === 'string') {
    return valor;
  }

  if (valor === undefined || valor === null) {
    return '';
  }

  return String(valor);
}

/** Lee un valor numérico del cuerpo o de la query. */
function leerEntero(valor: unknown, porDefecto: number): number {
  if (valor === undefined || valor === null || valor === '') {
    return porDefecto;
  }

  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.trunc(numero) : porDefecto;
}
