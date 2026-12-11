import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../config/app-config';
import { ApiResponse } from '../models/api-response';
import { ApiHttpError } from './api-error';
import { ApiService } from './api-service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('antepone la URL base de la API', () => {
    service.get<{ ok: boolean }>('/health').subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/health`);
    expect(req.request.method).toBe('GET');
    req.flush({ ok: true });
  });

  it('normaliza las rutas que no empiezan con slash', () => {
    service.get('/health').subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/health`);
    expect(req.request.url).toBe(`${APP_CONFIG.apiUrl}/health`);
    req.flush({});
  });

  it('envía el cuerpo en las peticiones POST', () => {
    const body = { email: 'user@upc.edu.pe' };

    service.post('/auth/login', body).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('envía el cuerpo en las peticiones PATCH', () => {
    const body = { estadoId: '2', comentario: 'Avance' };

    service.patch('/tickets/1/estado', body).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/tickets/1/estado`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('omite los parámetros opcionales vacíos', () => {
    service
      .get('/tickets', {
        estado: undefined,
        prioridad: null,
        tecnicoId: '',
        page: 0,
      })
      .subscribe();

    const req = httpMock.expectOne((r) => r.url === `${APP_CONFIG.apiUrl}/tickets`);
    expect(req.request.params.has('estado')).toBe(false);
    expect(req.request.params.has('prioridad')).toBe(false);
    expect(req.request.params.has('tecnicoId')).toBe(false);
    expect(req.request.params.get('page')).toBe('0');
    req.flush({});
  });

  it('envía los parámetros repetidos cuando el valor es una lista', () => {
    service.get('/tickets', { estado: ['Abierto', 'Cerrado'] }).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${APP_CONFIG.apiUrl}/tickets`);
    expect(req.request.params.getAll('estado')).toEqual(['Abierto', 'Cerrado']);
    req.flush({});
  });

  it('no envía query string cuando no queda ningún parámetro', () => {
    service.get('/tickets', { estado: undefined }).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${APP_CONFIG.apiUrl}/tickets`);
    expect(req.request.urlWithParams).toBe(`${APP_CONFIG.apiUrl}/tickets`);
    req.flush({});
  });

  it('desenvuelve el sobre { data } y devuelve el payload', () => {
    let resultado: { id: string } | undefined;

    service.get<{ id: string }>('/tickets/1').subscribe((data) => (resultado = data));

    httpMock
      .expectOne(`${APP_CONFIG.apiUrl}/tickets/1`)
      .flush({ data: { id: '1' }, message: 'Ticket encontrado' });

    expect(resultado).toEqual({ id: '1' });
  });

  it('expone el mensaje del backend en request()', () => {
    let sobre: ApiResponse<{ id: string }> | undefined;

    service.request<{ id: string }>('/tickets/1').subscribe((res) => (sobre = res));

    httpMock
      .expectOne(`${APP_CONFIG.apiUrl}/tickets/1`)
      .flush({ data: { id: '1' }, message: 'Ticket encontrado' });

    expect(sobre?.data).toEqual({ id: '1' });
    expect(sobre?.message).toBe('Ticket encontrado');
  });

  it('normaliza los errores a ApiHttpError con los errores por campo', () => {
    let error: ApiHttpError | undefined;

    service.get('/tickets').subscribe({ error: (err) => (error = err as ApiHttpError) });

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/tickets`).flush(
      { status: 400, message: 'Datos inválidos', errors: { titulo: 'El título es obligatorio' } },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(error).toBeInstanceOf(ApiHttpError);
    expect(error?.status).toBe(400);
    expect(error?.message).toBe('Datos inválidos');
    expect(error?.errors).toEqual({ titulo: 'El título es obligatorio' });
  });

  it('usa un mensaje por defecto cuando el backend no lo envía', () => {
    let error: ApiHttpError | undefined;

    service.get('/tickets/9').subscribe({ error: (err) => (error = err as ApiHttpError) });

    httpMock
      .expectOne(`${APP_CONFIG.apiUrl}/tickets/9`)
      .flush({}, { status: 404, statusText: 'Not Found' });

    expect(error?.status).toBe(404);
    expect(error?.message).toBe('El recurso solicitado no existe.');
  });
});
