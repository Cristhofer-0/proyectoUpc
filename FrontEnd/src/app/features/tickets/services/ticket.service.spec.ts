import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { ApiHttpError } from '../../../core/http/api-error';
import { Pagina } from '../../../shared/models/paginacion';
import { Ticket, TicketResumen } from '../../../shared/models/ticket';
import { TicketService } from './ticket.service';

describe('TicketService', () => {
  let service: TicketService;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  const ticketResumen: TicketResumen = {
    id: 'tkt-0001',
    codigo: 'TKT-0001',
    titulo: 'El monitor no enciende',
    estado: 'Nuevo',
    prioridad: { id: 'pri-001', nombre: 'Alta', slaHoras: 4 },
    tecnico: null,
    solicitante: { id: 'usr-001', nombre: 'M. Quispe' },
    slaHoras: 4,
    slaVencido: false,
    creadoEn: '2026-03-05T10:00:00.000Z',
    actualizadoEn: '2026-03-05T10:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(TicketService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  describe('listar', () => {
    it('envía los filtros, la paginación y el ordenamiento en la query', () => {
      service
        .listar({
          estado: 'Nuevo',
          prioridad: 'pri-001',
          tecnicoId: 'usr-002',
          desde: '2026-03-01',
          hasta: '2026-03-31',
          page: 2,
          size: 25,
          sort: { campo: 'codigo', direccion: 'asc' },
        })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === `${base}/tickets`);

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('estado')).toBe('Nuevo');
      expect(req.request.params.get('prioridad')).toBe('pri-001');
      expect(req.request.params.get('tecnicoId')).toBe('usr-002');
      expect(req.request.params.get('desde')).toBe('2026-03-01');
      expect(req.request.params.get('hasta')).toBe('2026-03-31');
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.get('size')).toBe('25');
      expect(req.request.params.get('sort')).toBe('codigo,asc');

      req.flush({ data: { content: [], page: 2, size: 25, total: 0, totalPages: 0 } });
    });

    it('omite los filtros vacíos y usa la primera página por defecto', () => {
      service.listar().subscribe();

      const req = httpMock.expectOne((r) => r.url === `${base}/tickets`);

      expect(req.request.params.has('estado')).toBe(false);
      expect(req.request.params.has('prioridad')).toBe(false);
      expect(req.request.params.has('tecnicoId')).toBe(false);
      expect(req.request.params.has('desde')).toBe(false);
      expect(req.request.params.has('hasta')).toBe(false);
      expect(req.request.params.has('sort')).toBe(false);
      expect(req.request.params.get('page')).toBe('0');
      expect(req.request.params.get('size')).toBe('10');

      req.flush({ data: { content: [], page: 0, size: 10, total: 0, totalPages: 0 } });
    });

    it('devuelve la página con sus metadatos', () => {
      let pagina: Pagina<TicketResumen> | undefined;

      service.listar().subscribe((resultado) => (pagina = resultado));

      httpMock.expectOne((r) => r.url === `${base}/tickets`).flush({
        data: { content: [ticketResumen], page: 0, size: 10, total: 1, totalPages: 1 },
        message: 'Se encontraron 1 ticket(s).',
      });

      expect(pagina?.total).toBe(1);
      expect(pagina?.content[0].codigo).toBe('TKT-0001');
    });
  });

  describe('detalle', () => {
    it('consulta el ticket por su identificador', () => {
      let ticket: Ticket | undefined;

      service.detalle('tkt-0001').subscribe((resultado) => (ticket = resultado));

      const req = httpMock.expectOne(`${base}/tickets/tkt-0001`);

      expect(req.request.method).toBe('GET');

      req.flush({
        data: {
          id: 'tkt-0001',
          codigo: 'TKT-0001',
          titulo: 'El monitor no enciende',
          descripcion: 'Se queda en negro',
          estado: 'Nuevo',
          estadoId: 'est-001',
          categoria: { id: 'cat-001', nombre: 'Hardware' },
          prioridad: { id: 'pri-001', nombre: 'Alta', slaHoras: 4 },
          solicitante: { id: 'usr-001', nombre: 'M. Quispe' },
          tecnico: null,
          fechaAsignacion: null,
          fechaResolucion: null,
          slaHoras: 4,
          slaVencido: false,
          horasRestantesSla: 3,
          creadoEn: '2026-03-05T10:00:00.000Z',
          actualizadoEn: '2026-03-05T10:00:00.000Z',
          bitacora: [],
          transicionesPermitidas: ['En análisis'],
        },
      });

      expect(ticket?.codigo).toBe('TKT-0001');
      expect(ticket?.transicionesPermitidas).toEqual(['En análisis']);
    });

    it('propaga el 404 cuando el ticket no existe', () => {
      let error: ApiHttpError | undefined;

      service.detalle('tkt-9999').subscribe({ error: (err) => (error = err as ApiHttpError) });

      httpMock
        .expectOne(`${base}/tickets/tkt-9999`)
        .flush({ status: 404, message: 'El ticket solicitado no existe.' }, { status: 404, statusText: 'Not Found' });

      expect(error?.status).toBe(404);
      expect(error?.message).toContain('no existe');
    });
  });

  describe('crear', () => {
    it('envía el cuerpo del alta y devuelve el ticket creado', () => {
      let id: string | undefined;

      service
        .crear({
          titulo: 'El monitor no enciende',
          descripcion: 'Se queda en negro al encenderlo',
          categoriaId: 'cat-001',
          prioridadId: 'pri-001',
        })
        .subscribe((creado) => (id = creado.id));

      const req = httpMock.expectOne(`${base}/tickets`);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        titulo: 'El monitor no enciende',
        descripcion: 'Se queda en negro al encenderlo',
        categoriaId: 'cat-001',
        prioridadId: 'pri-001',
      });

      req.flush({ data: { id: 'tkt-0014', codigo: 'TKT-0014', estado: 'Nuevo' } });

      expect(id).toBe('tkt-0014');
    });

    it('propaga los errores por campo del 400', () => {
      let error: ApiHttpError | undefined;

      service
        .crear({ titulo: '', descripcion: '', categoriaId: '', prioridadId: '' })
        .subscribe({ error: (err) => (error = err as ApiHttpError) });

      httpMock.expectOne(`${base}/tickets`).flush(
        {
          status: 400,
          message: 'Revisa los datos del ticket.',
          errors: { titulo: 'El título es obligatorio.', descripcion: 'La descripción es obligatoria.' },
        },
        { status: 400, statusText: 'Bad Request' },
      );

      expect(error?.status).toBe(400);
      expect(error?.errors['titulo']).toBe('El título es obligatorio.');
      expect(error?.errors['descripcion']).toBe('La descripción es obligatoria.');
    });
  });

  describe('asignar', () => {
    it('envía el técnico por PUT y devuelve el ticket actualizado', () => {
      service.asignar('tkt-0001', 'usr-002').subscribe();

      const req = httpMock.expectOne(`${base}/tickets/tkt-0001/asignacion`);

      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ tecnicoId: 'usr-002' });

      req.flush({ data: { id: 'tkt-0001' } });
    });

    it('propaga el 403 cuando el rol no puede asignar', () => {
      let error: ApiHttpError | undefined;

      service.asignar('tkt-0001', 'usr-002').subscribe({
        error: (err) => (error = err as ApiHttpError),
      });

      httpMock.expectOne(`${base}/tickets/tkt-0001/asignacion`).flush(
        { status: 403, message: 'Sólo el coordinador puede asignar tickets a un técnico.' },
        { status: 403, statusText: 'Forbidden' },
      );

      expect(error?.status).toBe(403);
    });
  });

  describe('cambiarEstado', () => {
    it('envía el estado destino y el comentario por PATCH', () => {
      service
        .cambiarEstado('tkt-0001', { estadoId: 'En análisis', comentario: 'Revisando el cable' })
        .subscribe();

      const req = httpMock.expectOne(`${base}/tickets/tkt-0001/estado`);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({
        estadoId: 'En análisis',
        comentario: 'Revisando el cable',
      });

      req.flush({ data: { id: 'tkt-0001', estado: 'En análisis' } });
    });

    it('propaga el 409 con la regla incumplida (CP-015)', () => {
      let error: ApiHttpError | undefined;

      service.cambiarEstado('tkt-0001', { estadoId: 'Cerrado' }).subscribe({
        error: (err) => (error = err as ApiHttpError),
      });

      httpMock.expectOne(`${base}/tickets/tkt-0001/estado`).flush(
        {
          status: 409,
          message:
            'No se puede cambiar el estado de «Nuevo» a «Cerrado». Las transiciones permitidas desde «Nuevo» son: En análisis.',
        },
        { status: 409, statusText: 'Conflict' },
      );

      expect(error?.status).toBe(409);
      expect(error?.message).toContain('transiciones permitidas');
    });
  });

  describe('reabrir', () => {
    it('envía el motivo de la reapertura por POST', () => {
      service.reabrir('tkt-0011', 'El problema persiste').subscribe();

      const req = httpMock.expectOne(`${base}/tickets/tkt-0011/reapertura`);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ motivo: 'El problema persiste' });

      req.flush({ data: { id: 'tkt-0011', estado: 'Reabierto' } });
    });

    it('propaga el 409 cuando el ticket no es reabrible', () => {
      let error: ApiHttpError | undefined;

      service.reabrir('tkt-0001', 'El problema persiste').subscribe({
        error: (err) => (error = err as ApiHttpError),
      });

      httpMock.expectOne(`${base}/tickets/tkt-0001/reapertura`).flush(
        { status: 409, message: 'No se puede reabrir un ticket en estado «Nuevo».' },
        { status: 409, statusText: 'Conflict' },
      );

      expect(error?.status).toBe(409);
      expect(error?.message).toContain('No se puede reabrir');
    });
  });
});
