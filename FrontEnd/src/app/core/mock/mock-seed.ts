/**
 * Datos semilla del backend simulado.
 *
 * Es el estado inicial de la base de datos en memoria: 4 usuarios (uno por
 * rol), los catálogos de configuración (categorías, prioridades y estados) y
 * 13 tickets repartidos por los 7 estados del flujo, con bitácora y fechas
 * escalonadas para que los indicadores tengan valores realistas y haya
 * tickets con el SLA cumplido y con el SLA vencido.
 *
 * ## ⚠️ Credenciales **exclusivas del mock**
 *
 * | Rol            | Correo                  | Contraseña        |
 * | -------------- | ----------------------- | ----------------- |
 * | Solicitante    | `solicitante@upc.edu.pe`| `Password123!`     |
 * | Técnico        | `tecnico@upc.edu.pe`    | `Password123!`     |
 * | Coordinador    | `coordinador@upc.edu.pe`| `Password123!`     |
 * | Administrador  | `admin@admin.com`       | `admin@admin.com` |
 *
 * Estas cuentas **no existen** en el backend real: son datos inventados para
 * poder demostrar el sistema mientras Spring Boot no esté listo. Cuando el
 * backend real exista, `environment.useMockApi` pasa a `false` y el login
 * valida contra las credenciales que el equipo configure en Spring Boot
 * (hash + tabla `usuarios`), nunca contra este fichero.
 *
 * Los datos son **efímeros**: viven en memoria y se reinician al recargar la
 * página (es intencional; no conviene persistir datos inventados en el
 * navegador).
 */

import { AutorBitacora, TipoBitacora } from '../../shared/models/bitacora';
import { Categoria, Estado, Prioridad } from '../../shared/models/catalogo';
import { EstadoTicket, Ticket } from '../../shared/models/ticket';
import { Rol, UsuarioResumen } from '../../shared/models/usuario';
import type { UsuarioMock } from './mock-db';

/** Contraseña de los tres usuarios de demo del mock (sólo para desarrollo/demo). */
export const CONTRASENA_MOCK = 'Password123!';

/** Identificadores de los roles del catálogo. */
export const IDS_ROLES = {
  SOLICITANTE: 'rol-001',
  TECNICO: 'rol-002',
  COORDINADOR: 'rol-003',
  ADMINISTRADOR: 'rol-004',
} as const;

/** Catálogo de roles (HU-011). */
export const ROLES_SEMILLA: Rol[] = [
  {
    id: IDS_ROLES.SOLICITANTE,
    nombre: 'SOLICITANTE',
    descripcion: 'Registra tickets, consulta los suyos y reabre los casos sin resolver.',
    activo: true,
  },
  {
    id: IDS_ROLES.TECNICO,
    nombre: 'TECNICO',
    descripcion: 'Atiende los tickets asignados, cambia su estado y registra avances.',
    activo: true,
  },
  {
    id: IDS_ROLES.COORDINADOR,
    nombre: 'COORDINADOR',
    descripcion: 'Asigna tickets a los técnicos y consulta el tablero de indicadores.',
    activo: true,
  },
  {
    id: IDS_ROLES.ADMINISTRADOR,
    nombre: 'ADMINISTRADOR',
    descripcion: 'Gestiona los catálogos de configuración y los usuarios del sistema.',
    activo: true,
  },
];

/** Catálogo de categorías (HU-008). */
export const CATEGORIAS_SEMILLA: Categoria[] = [
  {
    id: 'cat-001',
    nombre: 'Hardware',
    descripcion: 'Equipos, periféricos y dispositivos de la organización.',
    activo: true,
  },
  {
    id: 'cat-002',
    nombre: 'Software',
    descripcion: 'Aplicaciones instaladas, licencias y errores de los sistemas internos.',
    activo: true,
  },
  {
    id: 'cat-003',
    nombre: 'Red',
    descripcion: 'Conectividad, WiFi, VPN y cableado de las aulas y laboratorios.',
    activo: true,
  },
];

/**
 * Catálogo de prioridades con su **SLA en horas** (HU-008).
 *
 * El SLA comprometido con el solicitante se toma de aquí (CP-010).
 */
export const PRIORIDADES_SEMILLA: Prioridad[] = [
  {
    id: 'pri-001',
    nombre: 'Alta',
    descripcion: 'Incidente que detiene la actividad del usuario.',
    activo: true,
    slaHoras: 4,
  },
  {
    id: 'pri-002',
    nombre: 'Media',
    descripcion: 'Incidente que degrada la actividad del usuario.',
    activo: true,
    slaHoras: 24,
  },
  {
    id: 'pri-003',
    nombre: 'Baja',
    descripcion: 'Solicitud de mejora o consulta sin impacto en la operación.',
    activo: true,
    slaHoras: 72,
  },
];

/** Catálogo de estados con su posición en el flujo (HU-008). */
export const ESTADOS_SEMILLA: Estado[] = [
  {
    id: 'est-001',
    nombre: 'Nuevo',
    descripcion: 'Ticket recién registrado, pendiente de triage.',
    activo: true,
    orden: 1,
    esFinal: false,
  },
  {
    id: 'est-002',
    nombre: 'En análisis',
    descripcion: 'El técnico está diagnosticando la incidencia.',
    activo: true,
    orden: 2,
    esFinal: false,
  },
  {
    id: 'est-003',
    nombre: 'En atención',
    descripcion: 'El técnico está ejecutando la solución.',
    activo: true,
    orden: 3,
    esFinal: false,
  },
  {
    id: 'est-004',
    nombre: 'En espera de terceros',
    descripcion: 'La solución depende de un proveedor o de otra área.',
    activo: true,
    orden: 4,
    esFinal: false,
  },
  {
    id: 'est-005',
    nombre: 'Resuelto',
    descripcion: 'La solución se aplicó; falta la confirmación del solicitante.',
    activo: true,
    orden: 5,
    esFinal: false,
  },
  {
    id: 'est-006',
    nombre: 'Cerrado',
    descripcion: 'El caso terminó; sólo queda la posibilidad de reabrirlo.',
    activo: true,
    orden: 6,
    esFinal: true,
  },
  {
    id: 'est-007',
    nombre: 'Reabierto',
    descripcion: 'El solicitante reabrió un ticket resuelto o cerrado.',
    activo: true,
    orden: 7,
    esFinal: false,
  },
];

/**
 * Los cuatro usuarios del mock, **uno por rol**.
 *
 * Sus credenciales son exclusivas del mock (ver la cabecera del fichero).
 */
export const USUARIOS_SEMILLA: UsuarioMock[] = [
  {
    id: 'usr-001',
    nombres: 'María',
    apellidos: 'Quispe Rojas',
    correo: 'solicitante@upc.edu.pe',
    rol: 'SOLICITANTE',
    rolId: IDS_ROLES.SOLICITANTE,
    activo: true,
    fechaCreacion: '2026-02-02T08:00:00.000Z',
    fechaUltimaActividad: '2026-12-09T09:12:00.000Z',
    password: CONTRASENA_MOCK,
  },
  {
    id: 'usr-002',
    nombres: 'Luis',
    apellidos: 'Torres Vega',
    correo: 'tecnico@upc.edu.pe',
    rol: 'TECNICO',
    rolId: IDS_ROLES.TECNICO,
    activo: true,
    fechaCreacion: '2026-02-02T08:00:00.000Z',
    fechaUltimaActividad: '2026-12-09T17:40:00.000Z',
    password: CONTRASENA_MOCK,
  },
  {
    id: 'usr-003',
    nombres: 'Ana',
    apellidos: 'Ríos Salazar',
    correo: 'coordinador@upc.edu.pe',
    rol: 'COORDINADOR',
    rolId: IDS_ROLES.COORDINADOR,
    activo: true,
    fechaCreacion: '2026-02-02T08:00:00.000Z',
    fechaUltimaActividad: '2026-12-10T08:05:00.000Z',
    password: CONTRASENA_MOCK,
  },
  {
    id: 'usr-004',
    nombres: 'Carlos',
    apellidos: 'Mendoza Paz',
    // Credenciales fijas del administrador para las pruebas manuales.
    correo: 'admin@admin.com',
    rol: 'ADMINISTRADOR',
    rolId: IDS_ROLES.ADMINISTRADOR,
    activo: true,
    fechaCreacion: '2026-02-02T08:00:00.000Z',
    fechaUltimaActividad: '2026-12-08T12:30:00.000Z',
    password: 'admin@admin.com',
  },
];

/** Entrada de bitácora described de forma relativa a la creación del ticket. */
interface EntradaSemilla {
  tipo: TipoBitacora;
  autorId: string;
  /** Horas transcurridas desde la creación del ticket. */
  horas: number;
  comentario: string;
}

/** Ticket descrito de forma relativa al instante actual. */
interface TicketSemilla {
  codigo: string;
  titulo: string;
  descripcion: string;
  categoriaId: string;
  prioridadId: string;
  estado: EstadoTicket;
  solicitanteId: string;
  tecnicoId: string | null;
  /** Horas antes de "ahora" en que se creó el ticket. */
  creadoEnHoras: number;
  /** Horas antes de "ahora" en que se asignó un técnico. */
  asignadoEnHoras: number | null;
  /** Horas antes de "ahora" en que se resolvió. */
  resueltoEnHoras: number | null;
  /** Horas antes de "ahora" en que se cerró. */
  cerradoEnHoras: number | null;
  /** Horas antes de "ahora" en que se reabrió. */
  reabiertoEnHoras: number | null;
  entradas: EntradaSemilla[];
}

/**
 * Tickets de ejemplo.
 *
 * Reparto por estados: 2 en `Nuevo`, 2 en `En análisis`, 2 en `En atención`,
 * 2 en `En espera de terceros`, 2 en `Resuelto`, 2 en `Cerrado` y 1 en
 * `Reabierto`.
 *
 * Los tiempos son deliberados: hay tickets **dentro** del SLA (TKT-0001: 2 h
 * de 4 h) y tickets **vencidos** (TKT-0003: 26 h de 4 h), tickets resueltos
 * dentro del SLA (TKT-0009: 3 h de 4 h) y con la primera respuesta en 1, 2 o
 * 4 horas, para que los indicadores del tablero no sean planos.
 */
const TICKETS_SEMILLA: TicketSemilla[] = [
  {
    codigo: 'TKT-0001',
    titulo: 'El monitor de la sala B-204 no enciende',
    descripcion:
      'El monitor de la sala B-204 se queda en negro al encenderlo. El cable de video está bien conectado en la Notebook.',
    categoriaId: 'cat-001',
    prioridadId: 'pri-001',
    estado: 'Nuevo',
    solicitanteId: 'usr-001',
    tecnicoId: null,
    creadoEnHoras: 2,
    asignadoEnHoras: null,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [],
  },
  {
    codigo: 'TKT-0002',
    titulo: 'No puedo abrir los archivos adjuntos de Excel',
    descripcion:
      'Al abrir los adjuntos de las.Actas de reunión en Excel aparece el mensaje "el formato no es válido".',
    categoriaId: 'cat-002',
    prioridadId: 'pri-003',
    estado: 'Nuevo',
    solicitanteId: 'usr-001',
    tecnicoId: null,
    creadoEnHoras: 30,
    asignadoEnHoras: null,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [],
  },
  {
    codigo: 'TKT-0003',
    titulo: 'El WiFi no conecta en el aula A-101',
    descripcion:
      'Desde ayer por la tarde ningún equipo del aula A-101 consigue conectarse a la red institucional.',
    categoriaId: 'cat-003',
    prioridadId: 'pri-001',
    estado: 'En análisis',
    solicitanteId: 'usr-001',
    tecnicoId: 'usr-002',
    creadoEnHoras: 26,
    asignadoEnHoras: 24,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 3,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 5,
        comentario:
          'Se revisó la configuración del punto de acceso y se detectó que el cable de red del aula está dañado.',
      },
    ],
  },
  {
    codigo: 'TKT-0004',
    titulo: 'Solicitud de instalación de Microsoft Office',
    descripcion:
      'Se solicita la instalación de la suite Microsoft Office en el equipo de la oficina de admisión.',
    categoriaId: 'cat-002',
    prioridadId: 'pri-002',
    estado: 'En análisis',
    solicitanteId: 'usr-004',
    tecnicoId: null,
    creadoEnHoras: 10,
    asignadoEnHoras: null,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 1,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 2,
        comentario: 'Se verifica la versión del sistema operativo antes de proponer el instalador.',
      },
    ],
  },
  {
    codigo: 'TKT-0005',
    titulo: 'La impresora de la biblioteca se atasca al imprimir',
    descripcion:
      'La impresora de la biblioteca expulsa el papel a mitad de la impresión y se atasca el rodillo.',
    categoriaId: 'cat-001',
    prioridadId: 'pri-002',
    estado: 'En atención',
    solicitanteId: 'usr-001',
    tecnicoId: 'usr-002',
    creadoEnHoras: 6,
    asignadoEnHoras: 5,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 1,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 2,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 3,
        comentario: 'Estado actualizado de «En análisis» a «En atención».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 4,
        comentario: 'Se están limpiando los rodillos y se solicita el repuesto correspondiente.',
      },
    ],
  },
  {
    codigo: 'TKT-0006',
    titulo: 'La VPN se desconecta cada pocos minutos',
    descripcion:
      'La conexión VPN del equipo de la coordinación se corta cada diez minutos y hay que volver a autenticarse.',
    categoriaId: 'cat-003',
    prioridadId: 'pri-001',
    estado: 'En atención',
    solicitanteId: 'usr-003',
    tecnicoId: 'usr-002',
    creadoEnHoras: 20,
    asignadoEnHoras: 18,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 3,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 4,
        comentario: 'Estado actualizado de «En análisis» a «En atención».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 6,
        comentario: 'Se reprodujo el problema; se está revisando la configuración del cliente VPN.',
      },
    ],
  },
  {
    codigo: 'TKT-0007',
    titulo: 'Mi cuenta del sistema de notas está bloqueada',
    descripcion:
      'Al intentar ingresar al sistema de notas la cuenta indica que está bloqueada tras tres intentos fallidos.',
    categoriaId: 'cat-002',
    prioridadId: 'pri-002',
    estado: 'En espera de terceros',
    solicitanteId: 'usr-001',
    tecnicoId: 'usr-002',
    creadoEnHoras: 40,
    asignadoEnHoras: 38,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 3,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 4,
        comentario: 'Estado actualizado de «En análisis» a «En espera de terceros».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 8,
        comentario:
          'Se solicitó al área de sistemas el restablecimiento de la cuenta; queda pendiente su respuesta.',
      },
    ],
  },
  {
    codigo: 'TKT-0008',
    titulo: 'Reposición de laptop para el laboratorio de redes',
    descripcion:
      'El laboratorio de redes necesita dos laptops adicionales para el curso de regimens de cableado.',
    categoriaId: 'cat-001',
    prioridadId: 'pri-003',
    estado: 'En espera de terceros',
    solicitanteId: 'usr-003',
    tecnicoId: 'usr-002',
    creadoEnHoras: 50,
    asignadoEnHoras: 46,
    resueltoEnHoras: null,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 4,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 5,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 6,
        comentario: 'Estado actualizado de «En análisis» a «En espera de terceros».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-003',
        horas: 24,
        comentario:
          'El inventario de laptops del laboratorio está en revisión por parte del jefe de laboratorio.',
      },
    ],
  },
  {
    codigo: 'TKT-0009',
    titulo: 'El sistema de notas muestra un error 500 al consultar',
    descripcion:
      'Al abrir el listado de notas de un curso el sistema devuelve un error 500 y no muestra los resultados.',
    categoriaId: 'cat-002',
    prioridadId: 'pri-001',
    estado: 'Resuelto',
    solicitanteId: 'usr-001',
    tecnicoId: 'usr-002',
    creadoEnHoras: 30,
    asignadoEnHoras: 28,
    resueltoEnHoras: 27,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 2,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 2.5,
        comentario: 'Se identificó un fallo en el servicio de notas y se aplicó una corrección.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 3,
        comentario: 'Estado actualizado de «En análisis» a «Resuelto».',
      },
    ],
  },
  {
    codigo: 'TKT-0010',
    titulo: 'Cable de red dañado en el laboratorio de redes',
    descripcion:
      'Dos patched de red del laboratorio de redes no transmits señal en ninguno de los puertos del switch.',
    categoriaId: 'cat-003',
    prioridadId: 'pri-002',
    estado: 'Resuelto',
    solicitanteId: 'usr-001',
    tecnicoId: 'usr-002',
    creadoEnHoras: 100,
    asignadoEnHoras: 98,
    resueltoEnHoras: 90,
    cerradoEnHoras: null,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 2,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 5,
        comentario: 'Se confirmó el daño físico del cable y se pidió el reemplazo al almacén.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 10,
        comentario: 'Estado actualizado de «En análisis» a «Resuelto».',
      },
    ],
  },
  {
    codigo: 'TKT-0011',
    titulo: 'El proyector del aula C-101 no enciende',
    descripcion:
      'El proyector del aula C-101 no responde a la señal del equipo y no enciende el piloto.',
    categoriaId: 'cat-001',
    prioridadId: 'pri-002',
    estado: 'Cerrado',
    solicitanteId: 'usr-003',
    tecnicoId: 'usr-002',
    creadoEnHoras: 200,
    asignadoEnHoras: 198,
    resueltoEnHoras: 190,
    cerradoEnHoras: 180,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 2,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 6,
        comentario: 'Se cambió la fuente de energía del proyector y el equipo volvió a funcionar.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 10,
        comentario: 'Estado actualizado de «En análisis» a «Resuelto».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 20,
        comentario: 'Estado actualizado de «Resuelto» a «Cerrado».',
      },
    ],
  },
  {
    codigo: 'TKT-0012',
    titulo: 'Solicitud de alta de correo institucional',
    descripcion:
      'Solicitud de alta de la cuenta de correo institucional para una docente de nuevo ingreso.',
    categoriaId: 'cat-002',
    prioridadId: 'pri-003',
    estado: 'Cerrado',
    solicitanteId: 'usr-004',
    tecnicoId: 'usr-002',
    creadoEnHoras: 300,
    asignadoEnHoras: 298,
    resueltoEnHoras: 290,
    cerradoEnHoras: 280,
    reabiertoEnHoras: null,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 2,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'COMENTARIO',
        autorId: 'usr-002',
        horas: 6,
        comentario: 'La cuenta fue creada y se enviaron las credenciales al usuario.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 10,
        comentario: 'Estado actualizado de «En análisis» a «Resuelto».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 20,
        comentario: 'Estado actualizado de «Resuelto» a «Cerrado».',
      },
    ],
  },
  {
    codigo: 'TKT-0013',
    titulo: 'La impresora vuelve a atascarse (reapertura)',
    descripcion:
      'La impresora de la biblioteca se atasca nuevamente con el mismo rodillo que se reemplazó el mes pasado.',
    categoriaId: 'cat-001',
    prioridadId: 'pri-002',
    estado: 'Reabierto',
    solicitanteId: 'usr-001',
    tecnicoId: 'usr-002',
    creadoEnHoras: 120,
    asignadoEnHoras: 118,
    // El ticket se resolvió y se cerró, pero al reabrirlo deja de estar
    // resuelto: `fechaResolucion` vuelve a `null` (igual que hace el mock en
    // `POST /api/tickets/{id}/reapertura`). El historial queda en la bitácora.
    resueltoEnHoras: null,
    cerradoEnHoras: 105,
    reabiertoEnHoras: 5,
    entradas: [
      {
        tipo: 'ASIGNACION',
        autorId: 'usr-003',
        horas: 2,
        comentario: 'Ticket asignado al técnico Luis Torres Vega.',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 2,
        comentario: 'Estado actualizado de «Nuevo» a «En análisis».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 10,
        comentario: 'Estado actualizado de «En análisis» a «Resuelto».',
      },
      {
        tipo: 'CAMBIO_ESTADO',
        autorId: 'usr-002',
        horas: 15,
        comentario: 'Estado actualizado de «Resuelto» a «Cerrado».',
      },
      {
        tipo: 'REAPERTURA',
        autorId: 'usr-001',
        horas: 115,
        comentario:
          'El problema de atasco de la impresora persiste; se reabre el ticket para dar seguimiento.',
      },
    ],
  },
];

/**
 * Construye los tickets semilla con las fechas calculadas respecto al
 * instante actual.
 *
 * Las fechas son **relativas** a `ahora` para que el demo siempre sea
 * coherente: un ticket "resuelto hace 27 horas" dentro de un SLA de 4 horas
 * sólo lo está si la fecha de creación también se calcula hacia atrás.
 */
export function crearTicketsSemilla(ahora: Date = new Date()): Ticket[] {
  return TICKETS_SEMILLA.map((semilla) => construirTicket(semilla, ahora));
}

/** Construye un ticket a partir de su descripción relativa. */
function construirTicket(semilla: TicketSemilla, ahora: Date): Ticket {
  const categoria = CATEGORIAS_SEMILLA.find((item) => item.id === semilla.categoriaId);
  const prioridad = PRIORIDADES_SEMILLA.find((item) => item.id === semilla.prioridadId);
  const estado = ESTADOS_SEMILLA.find((item) => item.nombre === semilla.estado);
  const solicitante = USUARIOS_SEMILLA.find((item) => item.id === semilla.solicitanteId);
  const tecnico = USUARIOS_SEMILLA.find((item) => item.id === semilla.tecnicoId);

  const creadoEn = instante(semilla.creadoEnHoras, ahora);
  const bitacora = semilla.entradas.map((entrada, indice) => ({
    id: `bit-${semilla.codigo}-${indice + 1}`,
    autor: autorBitacora(entrada.autorId),
    fechaHora: instante(semilla.creadoEnHoras - entrada.horas, ahora),
    tipo: entrada.tipo,
    comentario: entrada.comentario,
  }));

  return {
    id: `tkt-${semilla.codigo.slice(4)}`,
    codigo: semilla.codigo,
    titulo: semilla.titulo,
    descripcion: semilla.descripcion,
    estado: semilla.estado,
    estadoId: estado?.id ?? 'est-001',
    categoria: { id: categoria?.id ?? 'cat-001', nombre: categoria?.nombre ?? 'Hardware' },
    prioridad: {
      id: prioridad?.id ?? 'pri-002',
      nombre: prioridad?.nombre ?? 'Media',
      slaHoras: prioridad?.slaHoras ?? 24,
    },
    solicitante: resumenUsuario(solicitante),
    tecnico: tecnico ? resumenUsuario(tecnico) : null,
    fechaAsignacion:
      semilla.asignadoEnHoras !== null ? instante(semilla.asignadoEnHoras, ahora) : null,
    fechaResolucion:
      semilla.resueltoEnHoras !== null ? instante(semilla.resueltoEnHoras, ahora) : null,
    slaHoras: prioridad?.slaHoras ?? 24,
    slaVencido: false,
    horasRestantesSla: null,
    creadoEn,
    actualizadoEn: bitacora.length > 0 ? bitacora[bitacora.length - 1].fechaHora : creadoEn,
    bitacora,
  };
}

/** Instante ISO-8601 situado `horas` antes de `ahora`. */
function instante(horas: number, ahora: Date): string {
  return new Date(ahora.getTime() - horas * 3_600_000).toISOString();
}

/** Nombre corto del usuario para mostrarlo en la interfaz. */
export function nombreMostrado(usuario: UsuarioMock): string {
  const iniciales = usuario.nombres
    .split(' ')
    .filter((parte) => parte.length > 0)
    .map((parte) => `${parte.charAt(0)}.`)
    .join(' ');
  return `${iniciales} ${usuario.apellidos.split(' ')[0]}`.trim();
}

/** Nombre completo del usuario. */
export function nombreCompleto(usuario: UsuarioMock): string {
  return `${usuario.nombres} ${usuario.apellidos}`.trim();
}

/** Proyección ligera del usuario (`UsuarioResumen`). */
function resumenUsuario(usuario: UsuarioMock | undefined): UsuarioResumen {
  if (!usuario) {
    return { id: 'desconocido', nombre: 'Usuario desconocido' };
  }

  return { id: usuario.id, nombre: nombreMostrado(usuario), rol: usuario.rol };
}

/** Autor de una entrada de bitácora. */
function autorBitacora(autorId: string): AutorBitacora {
  const usuario = USUARIOS_SEMILLA.find((item) => item.id === autorId);

  if (!usuario) {
    return { id: autorId, nombre: 'Usuario desconocido' };
  }

  return { id: usuario.id, nombre: nombreMostrado(usuario), rol: usuario.rol };
}
