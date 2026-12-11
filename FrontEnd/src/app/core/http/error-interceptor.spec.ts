import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { APP_CONFIG } from '../config/app-config';
import { AuthSession } from '../models/auth';
import { ApiHttpError } from './api-error';
import { errorInterceptor } from './error-interceptor';

describe('errorInterceptor', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  const sesion: AuthSession = {
    token: 'abc',
    user: { id: '1', email: 'user@upc.edu.pe', fullName: 'A B', roles: ['SOLICITANTE'] },
  };

  /** Lanza una petición y captura el error normalizado. */
  const pedir = (url: string): { error?: ApiHttpError } => {
    const capturado: { error?: ApiHttpError } = {};
    TestBed.inject(HttpClient)
      .get(url)
      .subscribe({ error: (err) => (capturado.error = err as ApiHttpError) });
    return capturado;
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('no interviene en las respuestas correctas (200)', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const capturado = pedir('/api/tickets');
    httpMock.expectOne('/api/tickets').flush({ data: [] }, { status: 200, statusText: 'OK' });

    expect(capturado.error).toBeUndefined();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('propaga los errores de validación por campo (400)', () => {
    const capturado = pedir('/api/tickets');

    httpMock.expectOne('/api/tickets').flush(
      {
        status: 400,
        message: 'Datos inválidos',
        errors: { titulo: 'El título es obligatorio' },
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(capturado.error).toBeInstanceOf(ApiHttpError);
    expect(capturado.error?.status).toBe(400);
    expect(capturado.error?.message).toBe('Datos inválidos');
    expect(capturado.error?.errors).toEqual({ titulo: 'El título es obligatorio' });
  });

  it('cierra la sesión y redirige a /login ante un 401', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const capturado = pedir('/api/tickets');
    httpMock
      .expectOne('/api/tickets')
      .flush({ status: 401, message: 'Token vencido' }, { status: 401, statusText: 'Unauthorized' });

    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/' } });
    expect(capturado.error?.status).toBe(401);
    expect(localStorage.getItem(APP_CONFIG.sessionStorageKey)).toBeNull();
  });

  it('redirige a /403 cuando el rol no tiene permiso (403)', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const capturado = pedir('/api/tickets/9');
    httpMock
      .expectOne('/api/tickets/9')
      .flush({ status: 403, message: 'Sin permiso' }, { status: 403, statusText: 'Forbidden' });

    expect(navigate).toHaveBeenCalledWith(['/403'], { queryParams: { returnUrl: '/' } });
    expect(capturado.error?.status).toBe(403);
    expect(capturado.error?.message).toBe('Sin permiso');
  });

  it('propaga el mensaje de un recurso inexistente (404)', () => {
    const capturado = pedir('/api/tickets/9');

    httpMock
      .expectOne('/api/tickets/9')
      .flush({ status: 404, message: 'El ticket no existe' }, { status: 404, statusText: 'Not Found' });

    expect(capturado.error?.status).toBe(404);
    expect(capturado.error?.message).toBe('El ticket no existe');
  });

  it('propaga el mensaje de la regla de negocio incumplida (409)', () => {
    const capturado = pedir('/api/tickets/1/estado');

    httpMock.expectOne('/api/tickets/1/estado').flush(
      { status: 409, message: 'No se puede cerrar un ticket en estado Resuelto' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(capturado.error?.status).toBe(409);
    expect(capturado.error?.message).toBe('No se puede cerrar un ticket en estado Resuelto');
  });

  it('devuelve un mensaje genérico ante un error del servidor (5xx)', () => {
    const capturado = pedir('/api/tickets');

    httpMock.expectOne('/api/tickets').flush({}, { status: 500, statusText: 'Server Error' });

    expect(capturado.error?.status).toBe(500);
    expect(capturado.error?.message).toContain('servidor');
  });

  it('no redirige cuando falla el propio login (evita el bucle)', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const capturado = pedir('/api/auth/login');
    httpMock.expectOne('/api/auth/login').flush(
      { status: 401, message: 'Credenciales incorrectas' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(navigate).not.toHaveBeenCalled();
    expect(capturado.error?.status).toBe(401);
    expect(capturado.error?.message).toBe('Credenciales incorrectas');
  });
});
