import { HttpParams, HttpRequest } from '@angular/common/http';
import { ApiHttpError } from '../http/api-error';
import { Usuario } from '../../shared/models/usuario';
import { RolNombre } from '../../shared/models/usuario';
import { Indicadores } from '../../shared/models/indicadores';
import { Pagina } from '../../shared/models/paginacion';
import { Ticket } from '../../shared/models/ticket';
import { TicketResumen } from '../../shared/models/ticket';
import { obtenerDb, reiniciarDb, UsuarioMock } from './mock-db';
import { ejecutarMock, PREFIJO_TOKEN } from './mock-router';

/** Respuesta del login del mock. */
interface SesionMock {
  token: string;
  user: { id: string; email: string; fullName: string; roles: RolNombre[] };
}

describe('mock-router', () => {
  /** Construye una petición HTTP con query params opcionales. */
  const peticion = (
    metodo: string,
    url: string,
    cuerpo?: unknown,
    params: Record<string, string> = {},
  ): HttpRequest<unknown> =>
    new HttpRequest(metodo, url, cuerpo ?? null, {
      params: new HttpParams({ fromObject: params }),
    });

  /** Usuario semilla del rol indicado. */
  const usuario = (rol: RolNombre): UsuarioMock => {
    const encontrado = obtenerDb().usuarios.find((item) => item.rol === rol);

    if (!encontrado) {
      throw new Error(`El mock no tiene ningún usuario con el rol ${rol}`);
    }

    return encontrado;
  };

  /** Ejecuta la petición y devuelve el payload. */
  const ejecutar = (
    metodo: string,
    url: string,
    opciones: {
      cuerpo?: unknown;
      params?: Record<string, string>;
      rol?: RolNombre;
    } = {},
  ): unknown =>
    ejecutarMock(
      peticion(metodo, url, opciones.cuerpo, opciones.params),
      opciones.rol ? usuario(opciones.rol) : null,
    ).data;

  /** Ejecuta la petición esperando un error con el código indicado. */
  const ejecutarConError = (
    metodo: string,
    url: string,
    opciones: {
      cuerpo?: unknown;
      params?: Record<string, string>;
      rol?: RolNombre;
    } = {},
  ): ApiHttpError => {
    try {
      ejecutar(metodo, url, opciones);
    } catch (error) {
      if (error instanceof ApiHttpError) {
        return error;
      }
      throw error;
    }

    throw new Error('La petición debía fallar y no ha fallado');
  };

  beforeEach(() => {
    reiniciarDb();
  });

  describe('POST /api/auth/login', () => {
    it('devuelve el token y el usuario con credenciales válidas (CP-012)', () => {
      const sesion = ejecutar('POST', '/api/auth/login', {
        cuerpo: { email: 'tecnico@upc.edu.pe', password: 'Password123!' },
      }) as SesionMock;

      expect(sesion.token).toBe(`${PREFIJO_TOKEN}usr-002`);
      expect(sesion.user.email).toBe('tecnico@upc.edu.pe');
      expect(sesion.user.roles).toEqual(['TECNICO']);
    });

    it('acepta las credenciales fijas del administrador', () => {
      const sesion = ejecutar('POST', '/api/auth/login', {
        cuerpo: { email: 'admin@admin.com', password: 'admin@admin.com' },
      }) as SesionMock;

      expect(sesion.token).toBe(`${PREFIJO_TOKEN}usr-004`);
      expect(sesion.user.email).toBe('admin@admin.com');
      expect(sesion.user.roles).toEqual(['ADMINISTRADOR']);
    });

    it('rechaza una contraseña incorrecta con 401 (CP-012)', () => {
      const error = ejecutarConError('POST', '/api/auth/login', {
        cuerpo: { email: 'tecnico@upc.edu.pe', password: 'incorrecta' },
      });

      expect(error.status).toBe(401);
    });

    it('rechaza un correo inexistente con 401', () => {
      const error = ejecutarConError('POST', '/api/auth/login', {
        cuerpo: { email: 'nadie@upc.edu.pe', password: 'Password123!' },
      });

      expect(error.status).toBe(401);
    });

    it('exige correo y contraseña con 400 y errores por campo', () => {
      const error = ejecutarConError('POST', '/api/auth/login', { cuerpo: {} });

      expect(error.status).toBe(400);
      expect(error.errors['email']).toBeDefined();
      expect(error.errors['password']).toBeDefined();
    });
  });

  describe('autenticación', () => {
    it('devuelve 401 sin token en las rutas protegidas (CP-002)', () => {
      const error = ejecutarConError('GET', '/api/tickets');

      expect(error.status).toBe(401);
      expect(error.message).toContain('Token');
    });

    it('devuelve 404 para una ruta que no existe', () => {
      const error = ejecutarConError('GET', '/api/no-existe', { rol: 'COORDINADOR' });

      expect(error.status).toBe(404);
    });
  });

  describe('GET /api/tickets', () => {
    it('devuelve una página con sus metadatos (CP-014)', () => {
      const pagina = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
        params: { page: '0', size: '5' },
      }) as Pagina<TicketResumen>;

      expect(pagina.content).toHaveLength(5);
      expect(pagina.page).toBe(0);
      expect(pagina.size).toBe(5);
      expect(pagina.total).toBe(13);
      expect(pagina.totalPages).toBe(3);
    });

    it('el solicitante sólo ve sus propios tickets', () => {
      const pagina = ejecutar('GET', '/api/tickets', {
        rol: 'SOLICITANTE',
      }) as Pagina<TicketResumen>;

      expect(pagina.total).toBe(8);
      expect(pagina.content.every((ticket) => ticket.solicitante.id === 'usr-001')).toBe(true);
    });

    it('el técnico ve los asignados y los no asignados', () => {
      const pagina = ejecutar('GET', '/api/tickets', { rol: 'TECNICO' }) as Pagina<TicketResumen>;

      expect(pagina.total).toBe(13);
    });

    it('filtra por estado', () => {
      const pagina = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
        params: { estado: 'Resuelto' },
      }) as Pagina<TicketResumen>;

      expect(pagina.total).toBe(2);
      expect(pagina.content.every((ticket) => ticket.estado === 'Resuelto')).toBe(true);
    });

    it('filtra por prioridad', () => {
      const pagina = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
        params: { prioridad: 'pri-001' },
      }) as Pagina<TicketResumen>;

      expect(pagina.total).toBe(4);
    });

    it('filtra por técnico', () => {
      const pagina = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
        params: { tecnicoId: 'usr-002' },
      }) as Pagina<TicketResumen>;

      expect(pagina.total).toBe(10);
    });

    it('filtra por rango de fechas', () => {
      const pagina = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
        params: { desde: '2020-01-01', hasta: '2020-01-02' },
      }) as Pagina<TicketResumen>;

      expect(pagina.total).toBe(0);
    });

    it('ordena por el parámetro `sort`', () => {
      const ascendente = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
        params: { sort: 'creadoEn,asc' },
      }) as Pagina<TicketResumen>;

      const descendente = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
        params: { sort: 'creadoEn,desc' },
      }) as Pagina<TicketResumen>;

      expect(ascendente.content[0].codigo).toBe('TKT-0012');
      expect(descendente.content[0].codigo).toBe('TKT-0001');
    });

    it('calcula el SLA de cada fila al leerla', () => {
      const pagina = ejecutar('GET', '/api/tickets', {
        rol: 'COORDINADOR',
      }) as Pagina<TicketResumen>;

      const vencido = pagina.content.find((ticket) => ticket.codigo === 'TKT-0003');
      const enPlazo = pagina.content.find((ticket) => ticket.codigo === 'TKT-0001');

      expect(vencido?.slaVencido).toBe(true);
      expect(enPlazo?.slaVencido).toBe(false);
    });
  });

  describe('GET /api/tickets/{id}', () => {
    it('devuelve el detalle con la bitácora cronológica (CP-017)', () => {
      const ticket = ejecutar('GET', '/api/tickets/tkt-0003', { rol: 'TECNICO' }) as Ticket & {
        bitacora: { fechaHora: string }[];
      };

      expect(ticket.codigo).toBe('TKT-0003');
      expect(ticket.bitacora.length).toBeGreaterThan(1);

      const fechas = ticket.bitacora.map((entrada) => entrada.fechaHora);
      expect([...fechas].sort()).toEqual(fechas);
    });

    it('expone las transiciones permitidas según el rol', () => {
      const ticket = ejecutar('GET', '/api/tickets/tkt-0003', { rol: 'TECNICO' }) as Ticket;

      expect(ticket.transicionesPermitidas).toEqual(['En atención', 'En espera de terceros']);
    });

    it('devuelve 404 cuando el ticket no existe', () => {
      const error = ejecutarConError('GET', '/api/tickets/tkt-9999', { rol: 'COORDINADOR' });

      expect(error.status).toBe(404);
    });

    it('devuelve 403 cuando el solicitante pide el ticket de otro (CP-013)', () => {
      const error = ejecutarConError('GET', '/api/tickets/tkt-0011', { rol: 'SOLICITANTE' });

      expect(error.status).toBe(403);
    });
  });

  describe('POST /api/tickets', () => {
    it('crea el ticket con código correlativo y estado Nuevo (CP-006)', () => {
      const creado = ejecutar('POST', '/api/tickets', {
        rol: 'SOLICITANTE',
        cuerpo: {
          titulo: 'Proyector sin señal en el aula D-3',
          descripcion: 'El proyector no muestra la imagen del equipo.',
          categoriaId: 'cat-001',
          prioridadId: 'pri-002',
        },
      }) as { id: string; codigo: string; estado: string };

      expect(creado.codigo).toBe('TKT-0014');
      expect(creado.estado).toBe('Nuevo');

      const ticket = ejecutar('GET', `/api/tickets/${creado.id}`, {
        rol: 'SOLICITANTE',
      }) as Ticket;

      expect(ticket.slaHoras).toBe(24);
      expect(ticket.solicitante.id).toBe('usr-001');
    });

    it('devuelve 400 con los errores por campo', () => {
      const error = ejecutarConError('POST', '/api/tickets', {
        rol: 'SOLICITANTE',
        cuerpo: { titulo: '', descripcion: '', categoriaId: 'x', prioridadId: 'y' },
      });

      expect(error.status).toBe(400);
      expect(error.errors['titulo']).toBeDefined();
      expect(error.errors['descripcion']).toBeDefined();
      expect(error.errors['categoriaId']).toBeDefined();
      expect(error.errors['prioridadId']).toBeDefined();
    });

    it('devuelve 403 si el rol no puede registrar tickets', () => {
      const error = ejecutarConError('POST', '/api/tickets', {
        rol: 'TECNICO',
        cuerpo: {
          titulo: 'Prueba',
          descripcion: 'Prueba',
          categoriaId: 'cat-001',
          prioridadId: 'pri-002',
        },
      });

      expect(error.status).toBe(403);
    });
  });

  describe('PUT /api/tickets/{id}/asignacion', () => {
    it('asigna el técnico y lo registra en la bitácora (CP-007)', () => {
      const ticket = ejecutar('PUT', '/api/tickets/tkt-0001/asignacion', {
        rol: 'COORDINADOR',
        cuerpo: { tecnicoId: 'usr-002' },
      }) as Ticket;

      expect(ticket.tecnico?.id).toBe('usr-002');
      expect(ticket.fechaAsignacion).not.toBeNull();
      expect(ticket.bitacora?.some((entrada) => entrada.tipo === 'ASIGNACION')).toBe(true);
    });

    it('devuelve 403 si quien asigna no es el coordinador (CP-007)', () => {
      const error = ejecutarConError('PUT', '/api/tickets/tkt-0001/asignacion', {
        rol: 'TECNICO',
        cuerpo: { tecnicoId: 'usr-002' },
      });

      expect(error.status).toBe(403);
    });

    it('devuelve 404 si el técnico no existe', () => {
      const error = ejecutarConError('PUT', '/api/tickets/tkt-0001/asignacion', {
        rol: 'COORDINADOR',
        cuerpo: { tecnicoId: 'usr-999' },
      });

      expect(error.status).toBe(404);
    });

    it('devuelve 400 si el usuario asignado no es un técnico', () => {
      const error = ejecutarConError('PUT', '/api/tickets/tkt-0001/asignacion', {
        rol: 'COORDINADOR',
        cuerpo: { tecnicoId: 'usr-001' },
      });

      expect(error.status).toBe(400);
    });
  });

  describe('PATCH /api/tickets/{id}/estado', () => {
    it('aplica la transición y la registra en la bitácora (CP-005)', () => {
      const ticket = ejecutar('PATCH', '/api/tickets/tkt-0001/estado', {
        rol: 'TECNICO',
        cuerpo: { estadoId: 'est-002', comentario: 'Se inicia el diagnóstico.' },
      }) as Ticket;

      expect(ticket.estado).toBe('En análisis');
      expect(ticket.bitacora?.some((entrada) => entrada.tipo === 'CAMBIO_ESTADO')).toBe(true);
    });

    it('devuelve 409 y no cambia el estado si la transición no está permitida (CP-015)', () => {
      const error = ejecutarConError('PATCH', '/api/tickets/tkt-0011/estado', {
        rol: 'TECNICO',
        cuerpo: { estadoId: 'est-003' },
      });

      expect(error.status).toBe(409);
      expect(error.message).toContain('Cerrado');

      const ticket = obtenerDb().tickets.find((item) => item.id === 'tkt-0011');
      expect(ticket?.estado).toBe('Cerrado');
    });

    it('fija la fecha de resolución al pasar a Resuelto', () => {
      const ticket = ejecutar('PATCH', '/api/tickets/tkt-0003/estado', {
        rol: 'TECNICO',
        cuerpo: { estadoId: 'est-003' },
      }) as Ticket;

      expect(ticket.estado).toBe('En atención');
      expect(ticket.fechaResolucion).toBeNull();

      const resuelto = ejecutar('PATCH', '/api/tickets/tkt-0003/estado', {
        rol: 'TECNICO',
        cuerpo: { estadoId: 'est-005' },
      }) as Ticket;

      expect(resuelto.estado).toBe('Resuelto');
      expect(resuelto.fechaResolucion).not.toBeNull();
    });

    it('devuelve 404 si el estado no existe', () => {
      const error = ejecutarConError('PATCH', '/api/tickets/tkt-0001/estado', {
        rol: 'TECNICO',
        cuerpo: { estadoId: 'est-999' },
      });

      expect(error.status).toBe(404);
    });
  });

  describe('bitácora', () => {
    it('añade un comentario con autor, fecha y hora (CP-009)', () => {
      const entrada = ejecutar('POST', '/api/tickets/tkt-0003/bitacora', {
        rol: 'TECNICO',
        cuerpo: { comentario: 'Se programó la visita al aula.' },
      }) as { comentario: string; autor: { id: string }; fechaHora: string };

      expect(entrada.comentario).toBe('Se programó la visita al aula.');
      expect(entrada.autor.id).toBe('usr-002');
      expect(entrada.fechaHora).toBeTruthy();
    });

    it('no altera los registros previos (CP-009)', () => {
      const antes = obtenerDb().tickets.find((item) => item.id === 'tkt-0003')?.bitacora?.length;

      ejecutar('POST', '/api/tickets/tkt-0003/bitacora', {
        rol: 'TECNICO',
        cuerpo: { comentario: 'Nuevo avance' },
      });

      const despues = obtenerDb().tickets.find((item) => item.id === 'tkt-0003')?.bitacora?.length;

      expect(despues).toBe((antes ?? 0) + 1);
    });

    it('devuelve la bitácora en orden cronológico (CP-017)', () => {
      const entradas = ejecutar('GET', '/api/tickets/tkt-0013/bitacora', {
        rol: 'COORDINADOR',
      }) as { fechaHora: string; tipo: string }[];

      const fechas = entradas.map((entrada) => entrada.fechaHora);
      expect([...fechas].sort()).toEqual(fechas);
      expect(entradas.some((entrada) => entrada.tipo === 'REAPERTURA')).toBe(true);
    });

    it('devuelve 400 si el comentario está vacío', () => {
      const error = ejecutarConError('POST', '/api/tickets/tkt-0003/bitacora', {
        rol: 'TECNICO',
        cuerpo: { comentario: '   ' },
      });

      expect(error.status).toBe(400);
    });
  });

  describe('POST /api/tickets/{id}/reapertura', () => {
    it('reabre un ticket resuelto y lo registra (CP-008)', () => {
      const ticket = ejecutar('POST', '/api/tickets/tkt-0009/reapertura', {
        rol: 'SOLICITANTE',
        cuerpo: { motivo: 'El error 500 vuelve a aparecer.' },
      }) as Ticket;

      expect(ticket.estado).toBe('Reabierto');
      expect(ticket.fechaResolucion).toBeNull();
      expect(ticket.bitacora?.some((entrada) => entrada.tipo === 'REAPERTURA')).toBe(true);
    });

    it('devuelve 409 si el ticket no está resuelto ni cerrado (CP-008)', () => {
      const error = ejecutarConError('POST', '/api/tickets/tkt-0001/reapertura', {
        rol: 'SOLICITANTE',
        cuerpo: { motivo: 'Sigue pendiente.' },
      });

      expect(error.status).toBe(409);
    });

    it('devuelve 403 si el solicitante no es el dueño del ticket', () => {
      const error = ejecutarConError('POST', '/api/tickets/tkt-0011/reapertura', {
        rol: 'SOLICITANTE',
        cuerpo: { motivo: 'No es mío.' },
      });

      expect(error.status).toBe(403);
    });

    it('devuelve 400 si falta el motivo', () => {
      const error = ejecutarConError('POST', '/api/tickets/tkt-0009/reapertura', {
        rol: 'SOLICITANTE',
        cuerpo: {},
      });

      expect(error.status).toBe(400);
      expect(error.errors['motivo']).toBeDefined();
    });
  });

  describe('catálogos', () => {
    it('lista las categorías, prioridades y estados', () => {
      expect(
        (ejecutar('GET', '/api/categorias', { rol: 'ADMINISTRADOR' }) as unknown[]).length,
      ).toBe(3);
      expect(
        (ejecutar('GET', '/api/prioridades', { rol: 'ADMINISTRADOR' }) as unknown[]).length,
      ).toBe(3);
      expect((ejecutar('GET', '/api/estados', { rol: 'ADMINISTRADOR' }) as unknown[]).length).toBe(
        7,
      );
    });

    it('las prioridades llevan su SLA en horas', () => {
      const prioridades = ejecutar('GET', '/api/prioridades', { rol: 'ADMINISTRADOR' }) as {
        nombre: string;
        slaHoras: number;
      }[];

      expect(prioridades.find((p) => p.nombre === 'Alta')?.slaHoras).toBe(4);
      expect(prioridades.find((p) => p.nombre === 'Media')?.slaHoras).toBe(24);
      expect(prioridades.find((p) => p.nombre === 'Baja')?.slaHoras).toBe(72);
    });

    it('crea una categoría (CP-018)', () => {
      const categoria = ejecutar('POST', '/api/categorias', {
        rol: 'ADMINISTRADOR',
        cuerpo: { nombre: 'Accesos' },
      }) as { id: string; nombre: string };

      expect(categoria.nombre).toBe('Accesos');
      expect(
        (obtenerDb().categorias as { id: string }[]).some((item) => item.id === categoria.id),
      ).toBe(true);
    });

    it('devuelve 403 si el rol no es administrador', () => {
      const error = ejecutarConError('POST', '/api/categorias', {
        rol: 'COORDINADOR',
        cuerpo: { nombre: 'Accesos' },
      });

      expect(error.status).toBe(403);
    });

    it('devuelve 409 si ya existe una categoría con el mismo nombre', () => {
      const error = ejecutarConError('POST', '/api/categorias', {
        rol: 'ADMINISTRADOR',
        cuerpo: { nombre: 'Hardware' },
      });

      expect(error.status).toBe(409);
    });

    it('actualiza y elimina una categoría', () => {
      const creada = ejecutar('POST', '/api/categorias', {
        rol: 'ADMINISTRADOR',
        cuerpo: { nombre: 'Accesos' },
      }) as { id: string };

      const actualizada = ejecutar('PUT', `/api/categorias/${creada.id}`, {
        rol: 'ADMINISTRADOR',
        cuerpo: { nombre: 'Accesos y permisos' },
      }) as { nombre: string };

      expect(actualizada.nombre).toBe('Accesos y permisos');

      ejecutar('DELETE', `/api/categorias/${creada.id}`, { rol: 'ADMINISTRADOR' });

      const error = ejecutarConError('GET', `/api/categorias/${creada.id}`, {
        rol: 'ADMINISTRADOR',
      });
      expect(error.status).toBe(404);
    });

    it('devuelve 400 si la prioridad tiene un SLA inválido', () => {
      const error = ejecutarConError('POST', '/api/prioridades', {
        rol: 'ADMINISTRADOR',
        cuerpo: { nombre: 'Crítica', slaHoras: 0 },
      });

      expect(error.status).toBe(400);
      expect(error.errors['slaHoras']).toBeDefined();
    });
  });

  describe('usuarios', () => {
    it('crea un usuario', () => {
      const creado = ejecutar('POST', '/api/usuarios', {
        rol: 'ADMINISTRADOR',
        cuerpo: {
          nombres: 'Rosa',
          apellidos: 'Pérez Salas',
          correo: 'rosa.perez@upc.edu.pe',
          password: 'Password123!',
          rolId: 'rol-002',
        },
      }) as Usuario;

      expect(creado.correo).toBe('rosa.perez@upc.edu.pe');
      expect(creado.rol).toBe('TECNICO');
      expect('password' in creado).toBe(false);
    });

    it('devuelve 409 si el correo ya está registrado (CP-011)', () => {
      const error = ejecutarConError('POST', '/api/usuarios', {
        rol: 'ADMINISTRADOR',
        cuerpo: {
          nombres: 'Otro',
          apellidos: 'Solicitante',
          correo: 'solicitante@upc.edu.pe',
          password: 'Password123!',
          rolId: 'rol-001',
        },
      });

      expect(error.status).toBe(409);
      expect(error.errors['correo']).toBeDefined();
    });

    it('devuelve 400 con los errores por campo', () => {
      const error = ejecutarConError('POST', '/api/usuarios', {
        rol: 'ADMINISTRADOR',
        cuerpo: { nombres: '', correo: 'no-es-correo', password: 'corto', rolId: 'rol-999' },
      });

      expect(error.status).toBe(400);
      expect(error.errors['nombres']).toBeDefined();
      expect(error.errors['correo']).toBeDefined();
      expect(error.errors['password']).toBeDefined();
      expect(error.errors['rolId']).toBeDefined();
    });

    it('devuelve 403 si el rol no es administrador', () => {
      const error = ejecutarConError('POST', '/api/usuarios', {
        rol: 'TECNICO',
        cuerpo: { nombres: 'X', apellidos: 'Y', correo: 'x@upc.edu.pe', password: 'Password123!' },
      });

      expect(error.status).toBe(403);
    });

    it('filtra el directorio por rol', () => {
      const usuarios = ejecutar('GET', '/api/usuarios', {
        rol: 'COORDINADOR',
        params: { rol: 'TECNICO' },
      }) as Usuario[];

      expect(usuarios).toHaveLength(1);
      expect(usuarios[0].rol).toBe('TECNICO');
    });

    it('actualiza y elimina un usuario', () => {
      const creado = ejecutar('POST', '/api/usuarios', {
        rol: 'ADMINISTRADOR',
        cuerpo: {
          nombres: 'Rosa',
          apellidos: 'Pérez Salas',
          correo: 'rosa.perez@upc.edu.pe',
          password: 'Password123!',
          rolId: 'rol-002',
        },
      }) as Usuario;

      const actualizado = ejecutar('PUT', `/api/usuarios/${creado.id}`, {
        rol: 'ADMINISTRADOR',
        cuerpo: { activo: false },
      }) as Usuario;

      expect(actualizado.activo).toBe(false);

      ejecutar('DELETE', `/api/usuarios/${creado.id}`, { rol: 'ADMINISTRADOR' });

      const error = ejecutarConError('GET', `/api/usuarios/${creado.id}`, {
        rol: 'ADMINISTRADOR',
      });
      expect(error.status).toBe(404);
    });
  });

  describe('GET /api/reportes/indicadores', () => {
    it('devuelve los 8 indicadores calculados sobre los tickets (CP-010)', () => {
      const indicadores = ejecutar('GET', '/api/reportes/indicadores', {
        rol: 'COORDINADOR',
      }) as Indicadores;

      expect(indicadores.totalTickets).toBe(13);
      expect(indicadores.porEstado).toHaveLength(7);
      expect(indicadores.porPrioridad.length).toBeGreaterThan(0);
      expect(indicadores.porTecnico.length).toBeGreaterThan(0);
      expect(indicadores.tiempoPromedioPrimeraRespuestaHoras).toBeGreaterThan(0);
      expect(indicadores.tiempoPromedioResolucionHoras).toBeGreaterThan(0);
      expect(indicadores.cumplimientoSlaPorcentaje + indicadores.slaVencidoPorcentaje).toBe(100);

      // Valores calculados sobre la semilla (CP-010): primera respuesta 1, 2 y 4 h
      // (media 2 h); resoluciones de 3, 10, 10 y 10 h (media 8.25 h); 4 tickets
      // con el SLA vencido de 13 (30.8 %).
      expect(indicadores.tiempoPromedioPrimeraRespuestaHoras).toBe(2);
      expect(indicadores.tiempoPromedioResolucionHoras).toBe(8.25);
      expect(indicadores.slaVencidoPorcentaje).toBe(30.8);
      expect(indicadores.cumplimientoSlaPorcentaje).toBe(69.2);
    });

    it('devuelve 403 si el rol no puede consultar el tablero', () => {
      const error = ejecutarConError('GET', '/api/reportes/indicadores', { rol: 'SOLICITANTE' });

      expect(error.status).toBe(403);
    });

    it('filtra por rango de fechas', () => {
      const indicadores = ejecutar('GET', '/api/reportes/indicadores', {
        rol: 'COORDINADOR',
        params: { desde: '2020-01-01', hasta: '2020-01-02' },
      }) as Indicadores;

      expect(indicadores.totalTickets).toBe(0);
    });
  });
});
