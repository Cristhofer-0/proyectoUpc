import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { ApiHttpError } from '../../../core/http/api-error';
import { BackendTicketDetalleDto, BackendTicketResumenDto } from '../../../core/http/backend-mappers';
import { Pagina } from '../../../shared/models/paginacion';
import { EstadoTicket, Ticket, TicketResumen } from '../../../shared/models/ticket';
import { TicketService } from './ticket.service';

describe('TicketService', () => {
  let service: TicketService;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  const ticketResumenBackend: BackendTicketResumenDto = {
    id: 1,
    codigo: 'TKT-0001',
    titulo: 'El monitor no enciende',
    estado: { codigo: 'NUEVO', nombre: 'Nuevo', color: '#6B7280' },
    categoria: { id: 1, nombre: 'Hardware' },
    prioridad: { id: 2, nombre: 'Alta', nivel: 2 },
    solicitante: { id: 1, nombre: 'M. Quispe' },
    tecnico: null,
    creadoEn: '2026-03-05T10:00:00.000Z',
    actualizadoEn: '2026-03-05T10:00:00.000Z',
    limiteRespuesta: '2026-03-05T11:00:00.000Z',
    limiteResolucion: '2026-03-05T18:00:00.000Z',
    sla: {
      respuestaCumplida: null,
      resolucionCumplida: null,
      respuestaVencida: false,
      resolucionVencida: false,
    },
  };

  const ticketDetalleBackend: BackendTicketDetalleDto = {
    ticket: ticketResumenBackend,
    descripcion: 'Se queda en negro',
    fechaAsignacion: null,
    fechaPrimeraRespuesta: null,
    fechaResolucion: null,
    fechaCierre: null,
    cantidadReaperturas: 0,
    accionesPermitidas: {
      puedeAsignar: true,
      puedeCambiarEstado: true,
      puedeComentar: true,
      puedeReabrir: false,
      transicionesPermitidas: ['EN_ANALISIS'],
    },
    bitacora: [],
    version: 1,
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
    it('envía los filtros con código de estado y prioridadId, paginación y ordenamiento', () => {
      service
        .listar({
          estado: 'En análisis',
          prioridad: '2',
          tecnicoId: '3',
          desde: '2026-03-01',
          hasta: '2026-03-31',
          page: 2,
          size: 25,
          sort: { campo: 'codigo', direccion: 'asc' },
        })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === `${base}/tickets`);

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('estado')).toBe('EN_ANALISIS');
      expect(req.request.params.get('prioridadId')).toBe('2');
      expect(req.request.params.get('tecnicoId')).toBe('3');
      expect(req.request.params.get('desde')).toBe('2026-03-01');
      expect(req.request.params.get('hasta')).toBe('2026-03-31');
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.get('size')).toBe('25');
      expect(req.request.params.get('sort')).toBe('codigo,asc');

      req.flush({ content: [], page: 2, size: 25, totalElements: 0, totalPages: 0 });
    });

    it('omite los filtros vacíos y usa la primera página por defecto', () => {
      service.listar().subscribe();

      const req = httpMock.expectOne((r) => r.url === `${base}/tickets`);

      expect(req.request.params.has('estado')).toBe(false);
      expect(req.request.params.has('prioridadId')).toBe(false);
      expect(req.request.params.has('tecnicoId')).toBe(false);
      expect(req.request.params.has('desde')).toBe(false);
      expect(req.request.params.has('hasta')).toBe(false);
      expect(req.request.params.has('sort')).toBe(false);
      expect(req.request.params.get('page')).toBe('0');
      expect(req.request.params.get('size')).toBe('10');

      req.flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 });
    });

    it('mapea PaginaResultado (totalElements -> total) y TicketResumenDTO', () => {
      let pagina: Pagina<TicketResumen> | undefined;

      service.listar().subscribe((resultado) => (pagina = resultado));

      httpMock.expectOne((r) => r.url === `${base}/tickets`).flush({
        content: [ticketResumenBackend],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      });

      expect(pagina?.total).toBe(1);
      expect(pagina?.content[0].id).toBe('1');
      expect(pagina?.content[0].codigo).toBe('TKT-0001');
      expect(pagina?.content[0].estado).toBe('Nuevo');
      expect(pagina?.content[0].slaHoras).toBe(8);
    });
  });

  describe('detalle', () => {
    it('consulta el ticket por su identificador y aplana TicketDetalleDTO', () => {
      let ticket: Ticket | undefined;

      service.detalle('1').subscribe((resultado) => (ticket = resultado));

      const req = httpMock.expectOne(`${base}/tickets/1`);
      expect(req.request.method).toBe('GET');
      req.flush(ticketDetalleBackend);

      expect(ticket?.codigo).toBe('TKT-0001');
      expect(ticket?.descripcion).toBe('Se queda en negro');
      expect(ticket?.transicionesPermitidas).toEqual(['En análisis']);
    });

    it('propaga el 404 cuando el ticket no existe', () => {
      let error: ApiHttpError | undefined;

      service.detalle('9999').subscribe({ error: (err) => (error = err as ApiHttpError) });

      httpMock
        .expectOne(`${base}/tickets/9999`)
        .flush(
          { status: 404, code: 'NO_ENCONTRADO', message: 'El ticket solicitado no existe.' },
          { status: 404, statusText: 'Not Found' },
        );

      expect(error?.status).toBe(404);
      expect(error?.message).toContain('no existe');
    });
  });

  describe('crear', () => {
    it('envía categoriaId y prioridadId numéricos y devuelve TicketCreado', () => {
      let id: string | undefined;

      service
        .crear({
          titulo: 'El monitor no enciende',
          descripcion: 'Se queda en negro al encenderlo',
          categoriaId: '1',
          prioridadId: '2',
        })
        .subscribe((creado) => (id = creado.id));

      const req = httpMock.expectOne(`${base}/tickets`);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        titulo: 'El monitor no enciende',
        descripcion: 'Se queda en negro al encenderlo',
        categoriaId: 1,
        prioridadId: 2,
      });

      req.flush(ticketDetalleBackend, { status: 201, statusText: 'Created' });

      expect(id).toBe('1');
    });

    it('propaga los errores por campo del 400 (formato array de Spring Boot)', () => {
      let error: ApiHttpError | undefined;

      service
        .crear({ titulo: '', descripcion: '', categoriaId: '1', prioridadId: '2' })
        .subscribe({ error: (err) => (error = err as ApiHttpError) });

      httpMock.expectOne(`${base}/tickets`).flush(
        {
          status: 400,
          code: 'VALIDACION_FALLIDA',
          message: 'Revisa los datos del ticket.',
          errors: [
            { campo: 'titulo', mensaje: 'El titulo es obligatorio.' },
            { campo: 'descripcion', mensaje: 'La descripcion es obligatoria.' },
          ],
        },
        { status: 400, statusText: 'Bad Request' },
      );

      expect(error?.status).toBe(400);
      expect(error?.errors['titulo']).toBe('El titulo es obligatorio.');
      expect(error?.errors['descripcion']).toBe('La descripcion es obligatoria.');
    });
  });

  describe('asignar', () => {
    it('envía tecnicoId numérico por PUT y devuelve el ticket actualizado', () => {
      service.asignar('1', '3').subscribe();

      const req = httpMock.expectOne(`${base}/tickets/1/asignacion`);

      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ tecnicoId: 3 });

      req.flush(ticketDetalleBackend);
    });
  });

  describe('cambiarEstado', () => {
    it('envía { estado: codigo, comentario } por PATCH', () => {
      service
        .cambiarEstado('1', { estado: 'En análisis', comentario: 'Revisando el cable' })
        .subscribe();

      const req = httpMock.expectOne(`${base}/tickets/1/estado`);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({
        estado: 'EN_ANALISIS',
        comentario: 'Revisando el cable',
      });

      req.flush(ticketDetalleBackend);
    });

    it('propaga el 409 con la regla incumplida (CP-015)', () => {
      let error: ApiHttpError | undefined;

      service.cambiarEstado('1', { estado: 'Cerrado' }).subscribe({
        error: (err) => (error = err as ApiHttpError),
      });

      httpMock.expectOne(`${base}/tickets/1/estado`).flush(
        {
          status: 409,
          code: 'TRANSICION_INVALIDA',
          message: 'No se puede cambiar el estado de Nuevo a Cerrado.',
        },
        { status: 409, statusText: 'Conflict' },
      );

      expect(error?.status).toBe(409);
      expect(error?.message).toContain('No se puede cambiar');
    });
  });

  describe('transiciones', () => {
    it('consulta GET /api/tickets/{id}/transiciones y traduce códigos a etiquetas', () => {
      let resultado: EstadoTicket[] | undefined;

      service.transiciones('1').subscribe((estados) => (resultado = estados));

      const req = httpMock.expectOne(`${base}/tickets/1/transiciones`);
      expect(req.request.method).toBe('GET');
      req.flush(['EN_ATENCION', 'EN_ESPERA_TERCEROS']);

      expect(resultado).toEqual(['En atención', 'En espera de terceros']);
    });
  });

  describe('reabrir', () => {
    it('envía el motivo de la reapertura por POST', () => {
      service.reabrir('1', 'El problema persiste tras el reinicio').subscribe();

      const req = httpMock.expectOne(`${base}/tickets/1/reapertura`);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ motivo: 'El problema persiste tras el reinicio' });

      req.flush(ticketDetalleBackend);
    });
  });
});
