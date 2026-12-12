import { Auth, AuthSession, CodigoPermiso } from '../models/auth';
import { Bitacora, TipoBitacora } from '../../shared/models/bitacora';
import { Categoria, Estado, Prioridad } from '../../shared/models/catalogo';
import { Indicadores } from '../../shared/models/indicadores';
import { Pagina } from '../../shared/models/paginacion';
import { EstadoTicket, Ticket, TicketCreado, TicketResumen } from '../../shared/models/ticket';
import { Rol, RolNombre, Usuario } from '../../shared/models/usuario';

/* -------------------------------------------------------------------------- */
/* DTOs del backend Spring Boot (SIGET)                                        */
/* -------------------------------------------------------------------------- */

export interface BackendUsuarioSesionDto {
  id: number;
  nombreCompleto: string;
  email: string;
  rol: RolNombre;
  permisos: CodigoPermiso[];
}

export interface BackendSesionDto {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  usuario: BackendUsuarioSesionDto;
}

export interface BackendPaginaResultado<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  sort?: string;
}

export interface BackendTicketEstadoDto {
  codigo: string;
  nombre: string;
  color?: string | null;
}

export interface BackendSlaDto {
  respuestaCumplida: boolean | null;
  resolucionCumplida: boolean | null;
  respuestaVencida: boolean;
  resolucionVencida: boolean;
}

export interface BackendAccionesPermitidasDto {
  puedeAsignar: boolean;
  puedeCambiarEstado: boolean;
  puedeComentar: boolean;
  puedeReabrir: boolean;
  transicionesPermitidas: string[];
}

export interface BackendBitacoraDto {
  id: number;
  tipo: TipoBitacora;
  autor: { id: number; nombre: string };
  creadoEn: string;
  comentario: string | null;
  estadoAnterior?: BackendTicketEstadoDto | null;
  estadoNuevo?: BackendTicketEstadoDto | null;
  tecnicoAnterior?: { id: number; nombre: string } | null;
  tecnicoNuevo?: { id: number; nombre: string } | null;
  imagen?: { url: string; nombre: string } | null;
}

export interface BackendTicketResumenDto {
  id: number;
  codigo: string;
  titulo: string;
  estado: BackendTicketEstadoDto;
  categoria: { id: number; nombre: string };
  prioridad: { id: number; nombre: string; nivel: number };
  solicitante: { id: number; nombre: string };
  tecnico: { id: number; nombre: string } | null;
  creadoEn: string;
  actualizadoEn: string;
  limiteRespuesta: string | null;
  limiteResolucion: string | null;
  sla: BackendSlaDto | null;
}

export interface BackendTicketDetalleDto {
  ticket: BackendTicketResumenDto;
  descripcion: string;
  fechaAsignacion: string | null;
  fechaPrimeraRespuesta: string | null;
  fechaResolucion: string | null;
  fechaCierre: string | null;
  cantidadReaperturas: number;
  accionesPermitidas: BackendAccionesPermitidasDto;
  bitacora: BackendBitacoraDto[];
  version: number;
}

export interface BackendUsuarioDto {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol: RolNombre;
  activo: boolean;
  fechaCreacion?: string;
  ultimoLogin?: string | null;
}

export interface BackendUsuarioResumenDto {
  id: number;
  nombreCompleto: string;
  email: string;
  rol: RolNombre;
  activo: boolean;
}

export interface BackendRolDto {
  id: number;
  codigo: RolNombre;
  nombre: string;
  descripcion?: string;
  permisos?: CodigoPermiso[];
}

export interface BackendCategoriaDto {
  id: number;
  nombre: string;
  descripcion?: string | null;
  activo: boolean;
}

export interface BackendPrioridadDto {
  id: number;
  nombre: string;
  nivel: number;
  tiempoRespuestaMin: number;
  tiempoResolucionMin: number;
  descripcion?: string | null;
  activo: boolean;
}

export interface BackendEstadoDto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  color?: string | null;
  orden: number;
  esInicial: boolean;
  esFinal: boolean;
  pausaSla: boolean;
  esSistema: boolean;
  activo: boolean;
}

export interface BackendIndicadoresDto {
  periodo?: { desde: string | null; hasta: string | null };
  totalTickets: number;
  sinAsignar?: number;
  porEstado: Array<{ codigo: string; nombre: string; total: number }>;
  porPrioridad: Array<{ id: number; nombre: string; total: number }>;
  porTecnico: Array<{ tecnicoId: number; nombre: string; total: number; abiertos?: number }>;
  tiempoPromedioPrimeraRespuestaMin: number | null;
  tiempoPromedioResolucionMin: number | null;
  sla: {
    respuesta?: {
      evaluados?: number;
      cumplidos?: number;
      vencidos?: number;
      porcentajeCumplimiento: number;
      porcentajeVencimiento: number;
    } | null;
    resolucion?: {
      evaluados?: number;
      cumplidos?: number;
      vencidos?: number;
      porcentajeCumplimiento: number;
      porcentajeVencimiento: number;
    } | null;
  } | null;
}

/* -------------------------------------------------------------------------- */
/* Mapeo de estados (código backend <-> etiqueta canónica UI)                 */
/* -------------------------------------------------------------------------- */

const CODIGO_A_LABEL: Record<string, EstadoTicket> = {
  NUEVO: 'Nuevo',
  EN_ANALISIS: 'En análisis',
  EN_ATENCION: 'En atención',
  EN_ESPERA_TERCEROS: 'En espera de terceros',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
  REABIERTO: 'Reabierto',
};

const LABEL_NORMALIZADO_A_CODIGO: Record<string, string> = {
  nuevo: 'NUEVO',
  'en analisis': 'EN_ANALISIS',
  'en atencion': 'EN_ATENCION',
  'en espera de terceros': 'EN_ESPERA_TERCEROS',
  resuelto: 'RESUELTO',
  cerrado: 'CERRADO',
  reabierto: 'REABIERTO',
};

function normalizarTexto(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Traduce un código de estado del backend (ej. `EN_ANALISIS`) a su etiqueta UI (`En análisis`). */
export function estadoCodigoALabel(codigo: string, fallbackNombre?: string): EstadoTicket {
  const clave = codigo?.trim().toUpperCase();
  if (clave && CODIGO_A_LABEL[clave]) {
    return CODIGO_A_LABEL[clave];
  }
  return (fallbackNombre ?? codigo) as EstadoTicket;
}

/** Traduce una etiqueta UI (ej. `En análisis`) o código al código que espera el backend (`EN_ANALISIS`). */
export function estadoLabelACodigo(valor: string): string {
  const limpio = valor?.trim() ?? '';
  if (!limpio) {
    return '';
  }
  const enMayusculas = limpio.toUpperCase();
  if (CODIGO_A_LABEL[enMayusculas]) {
    return enMayusculas;
  }
  const normalizado = normalizarTexto(limpio);
  if (LABEL_NORMALIZADO_A_CODIGO[normalizado]) {
    return LABEL_NORMALIZADO_A_CODIGO[normalizado];
  }
  return enMayusculas.replace(/\s+/g, '_');
}

/* -------------------------------------------------------------------------- */
/* Mappers de Autenticación                                                   */
/* -------------------------------------------------------------------------- */

export function mapUsuarioSesionDto(dto: BackendUsuarioSesionDto): Auth {
  return {
    id: String(dto.id),
    email: dto.email,
    fullName: dto.nombreCompleto,
    roles: [dto.rol],
    permisos: dto.permisos ?? [],
  };
}

export function mapSesionDto(dto: BackendSesionDto | AuthSession): AuthSession {
  if ('token' in dto && 'user' in dto && !('accessToken' in dto)) {
    return dto;
  }
  const backend = dto as BackendSesionDto;
  return {
    token: backend.accessToken,
    tokenType: backend.tokenType,
    expiresIn: backend.expiresIn,
    user: mapUsuarioSesionDto(backend.usuario),
  };
}

/* -------------------------------------------------------------------------- */
/* Mapper de Paginación                                                       */
/* -------------------------------------------------------------------------- */

export function mapPaginaResultado<TIn, TOut>(
  pagina: BackendPaginaResultado<TIn>,
  mapItem: (item: TIn) => TOut,
): Pagina<TOut> {
  return {
    content: (pagina.content ?? []).map(mapItem),
    page: pagina.page,
    size: pagina.size,
    total: pagina.totalElements,
    totalPages: pagina.totalPages,
  };
}

/* -------------------------------------------------------------------------- */
/* Mappers de Tickets y Bitácora                                              */
/* -------------------------------------------------------------------------- */

function calcularSlaHoras(creadoEn: string, limiteResolucion: string | null): number {
  if (!creadoEn || !limiteResolucion) {
    return 0;
  }
  const inicio = Date.parse(creadoEn);
  const limite = Date.parse(limiteResolucion);
  if (Number.isNaN(inicio) || Number.isNaN(limite) || limite <= inicio) {
    return 0;
  }
  return Math.round(((limite - inicio) / 3_600_000) * 100) / 100;
}

function calcularHorasRestantesSla(
  estado: EstadoTicket,
  slaVencido: boolean,
  limiteResolucion: string | null,
): number | null {
  if (slaVencido || !limiteResolucion || estado === 'Resuelto' || estado === 'Cerrado') {
    return null;
  }
  const limite = Date.parse(limiteResolucion);
  if (Number.isNaN(limite)) {
    return null;
  }
  const diffHoras = (limite - Date.now()) / 3_600_000;
  return Math.max(0, Math.round(diffHoras * 10) / 10);
}

export function mapBitacoraDto(dto: BackendBitacoraDto): Bitacora {
  return {
    id: String(dto.id),
    autor: {
      id: String(dto.autor.id),
      nombre: dto.autor.nombre,
    },
    fechaHora: dto.creadoEn,
    tipo: dto.tipo,
    comentario: dto.comentario ?? '',
    ...(dto.imagen ? { imagen: { url: dto.imagen.url, nombre: dto.imagen.nombre } } : {}),
  };
}

export function mapTicketResumenDto(dto: BackendTicketResumenDto): TicketResumen {
  const slaHoras = calcularSlaHoras(dto.creadoEn, dto.limiteResolucion);
  const slaVencido = Boolean(dto.sla?.resolucionVencida || dto.sla?.respuestaVencida);

  return {
    id: String(dto.id),
    codigo: dto.codigo,
    titulo: dto.titulo,
    estado: estadoCodigoALabel(dto.estado.codigo, dto.estado.nombre),
    prioridad: {
      id: String(dto.prioridad.id),
      nombre: dto.prioridad.nombre,
      slaHoras: slaHoras || undefined,
    },
    solicitante: {
      id: String(dto.solicitante.id),
      nombre: dto.solicitante.nombre,
    },
    tecnico: dto.tecnico
      ? {
          id: String(dto.tecnico.id),
          nombre: dto.tecnico.nombre,
        }
      : null,
    slaHoras,
    slaVencido,
    creadoEn: dto.creadoEn,
    actualizadoEn: dto.actualizadoEn,
  };
}

export function mapTicketDetalleDto(dto: BackendTicketDetalleDto): Ticket {
  const resumen = mapTicketResumenDto(dto.ticket);
  const horasRestantesSla = calcularHorasRestantesSla(
    resumen.estado,
    resumen.slaVencido,
    dto.ticket.limiteResolucion,
  );

  return {
    id: resumen.id,
    codigo: resumen.codigo,
    titulo: resumen.titulo,
    descripcion: dto.descripcion,
    estado: resumen.estado,
    estadoId: dto.ticket.estado.codigo,
    categoria: {
      id: String(dto.ticket.categoria.id),
      nombre: dto.ticket.categoria.nombre,
    },
    prioridad: resumen.prioridad,
    solicitante: resumen.solicitante,
    tecnico: resumen.tecnico,
    fechaAsignacion: dto.fechaAsignacion,
    fechaResolucion: dto.fechaResolucion,
    slaHoras: resumen.slaHoras,
    slaVencido: resumen.slaVencido,
    horasRestantesSla,
    creadoEn: resumen.creadoEn,
    actualizadoEn: resumen.actualizadoEn,
    bitacora: (dto.bitacora ?? []).map(mapBitacoraDto),
    transicionesPermitidas: (dto.accionesPermitidas?.transicionesPermitidas ?? []).map((codigo) =>
      estadoCodigoALabel(codigo),
    ),
  };
}

export function mapTicketCreadoDto(dto: BackendTicketDetalleDto): TicketCreado {
  return {
    id: String(dto.ticket.id),
    codigo: dto.ticket.codigo,
    estado: estadoCodigoALabel(dto.ticket.estado.codigo, dto.ticket.estado.nombre),
  };
}

/* -------------------------------------------------------------------------- */
/* Mappers de Usuarios y Roles                                                */
/* -------------------------------------------------------------------------- */

export function mapUsuarioDto(dto: BackendUsuarioDto): Usuario {
  return {
    id: String(dto.id),
    nombres: dto.nombres,
    apellidos: dto.apellidos,
    correo: dto.email,
    rol: dto.rol,
    activo: dto.activo,
    fechaCreacion: dto.fechaCreacion,
    fechaUltimaActividad: dto.ultimoLogin ?? null,
  };
}

export function mapUsuarioResumenDto(dto: BackendUsuarioResumenDto): Usuario {
  const partes = (dto.nombreCompleto ?? '').trim().split(/\s+/).filter(Boolean);
  const nombres = partes[0] ?? '';
  const apellidos = partes.slice(1).join(' ');

  return {
    id: String(dto.id),
    nombres,
    apellidos,
    correo: dto.email,
    rol: dto.rol,
    activo: dto.activo,
  };
}

export function mapRolDto(dto: BackendRolDto): Rol {
  return {
    id: String(dto.id),
    nombre: dto.codigo,
    descripcion: dto.descripcion,
    activo: true,
  };
}

/* -------------------------------------------------------------------------- */
/* Mappers de Catálogos                                                       */
/* -------------------------------------------------------------------------- */

export function mapCategoriaDto(dto: BackendCategoriaDto): Categoria {
  return {
    id: String(dto.id),
    nombre: dto.nombre,
    descripcion: dto.descripcion ?? undefined,
    activo: dto.activo,
  };
}

export function mapPrioridadDto(dto: BackendPrioridadDto): Prioridad {
  return {
    id: String(dto.id),
    nombre: dto.nombre,
    descripcion: dto.descripcion ?? undefined,
    activo: dto.activo,
    slaHoras: Math.round((dto.tiempoResolucionMin / 60) * 100) / 100,
    nivel: dto.nivel,
    tiempoRespuestaMin: dto.tiempoRespuestaMin,
    tiempoResolucionMin: dto.tiempoResolucionMin,
  };
}

export function mapEstadoDto(dto: BackendEstadoDto): Estado {
  return {
    id: String(dto.id),
    codigo: dto.codigo,
    nombre: CODIGO_A_LABEL[dto.codigo?.toUpperCase()] ?? dto.nombre,
    descripcion: dto.descripcion ?? undefined,
    color: dto.color ?? undefined,
    activo: dto.activo,
    orden: dto.orden,
    esFinal: dto.esFinal,
  };
}

/* -------------------------------------------------------------------------- */
/* Mapper de Indicadores (Reportes)                                           */
/* -------------------------------------------------------------------------- */

export function mapIndicadoresDto(dto: BackendIndicadoresDto): Indicadores {
  return {
    totalTickets: dto.totalTickets,
    porEstado: (dto.porEstado ?? []).map((item) => ({
      estado: estadoCodigoALabel(item.codigo, item.nombre),
      total: item.total,
    })),
    porPrioridad: (dto.porPrioridad ?? []).map((item) => ({
      prioridad: item.nombre,
      total: item.total,
    })),
    porTecnico: (dto.porTecnico ?? []).map((item) => ({
      tecnico: item.nombre,
      total: item.total,
    })),
    tiempoPromedioPrimeraRespuestaHoras:
      dto.tiempoPromedioPrimeraRespuestaMin != null
        ? Math.round((dto.tiempoPromedioPrimeraRespuestaMin / 60) * 100) / 100
        : 0,
    tiempoPromedioResolucionHoras:
      dto.tiempoPromedioResolucionMin != null
        ? Math.round((dto.tiempoPromedioResolucionMin / 60) * 100) / 100
        : 0,
    cumplimientoSlaPorcentaje: dto.sla?.resolucion?.porcentajeCumplimiento ?? 0,
    slaVencidoPorcentaje: dto.sla?.resolucion?.porcentajeVencimiento ?? 0,
  };
}
