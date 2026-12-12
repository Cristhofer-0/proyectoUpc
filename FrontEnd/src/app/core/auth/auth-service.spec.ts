import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { APP_CONFIG } from '../config/app-config';
import { BackendSesionDto, BackendUsuarioSesionDto } from '../http/backend-mappers';
import { AuthSession } from '../models/auth';
import { AuthService } from './auth-service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  /** Respuesta real de POST /api/auth/login (SesionDTO). */
  const backendSesion: BackendSesionDto = {
    accessToken: 'abc',
    tokenType: 'Bearer',
    expiresIn: 3600,
    usuario: {
      id: 1,
      nombreCompleto: 'A B',
      email: 'user@upc.edu.pe',
      rol: 'COORDINADOR',
      permisos: ['TICKET_VER_TODOS', 'TICKET_ASIGNAR', 'REPORTE_VER'],
    },
  };

  /** Sesión normalizada esperada en memoria y localStorage. */
  const sesionEsperada: AuthSession = {
    token: 'abc',
    tokenType: 'Bearer',
    expiresIn: 3600,
    user: {
      id: '1',
      email: 'user@upc.edu.pe',
      fullName: 'A B',
      roles: ['COORDINADOR'],
      permisos: ['TICKET_VER_TODOS', 'TICKET_ASIGNAR', 'REPORTE_VER'],
    },
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('guarda el token, el usuario, su rol y sus permisos al iniciar sesión', () => {
    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush(backendSesion);

    expect(service.token).toBe('abc');
    expect(service.user()?.fullName).toBe('A B');
    expect(service.roles()).toEqual(['COORDINADOR']);
    expect(service.permisos()).toEqual(['TICKET_VER_TODOS', 'TICKET_ASIGNAR', 'REPORTE_VER']);
    expect(service.isAuthenticated()).toBe(true);
  });

  it('persiste la sesión en localStorage para sobrevivir a un refresco', () => {
    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush(backendSesion);

    expect(JSON.parse(localStorage.getItem(APP_CONFIG.sessionStorageKey) ?? 'null')).toEqual(
      sesionEsperada,
    );
  });

  it('reconoce los roles y permisos del usuario', () => {
    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush(backendSesion);

    expect(service.hasRole('COORDINADOR')).toBe(true);
    expect(service.hasRole('ADMINISTRADOR')).toBe(false);
    expect(service.hasRole('ADMINISTRADOR', 'COORDINADOR')).toBe(true);
    expect(service.hasPermission('TICKET_ASIGNAR')).toBe(true);
    expect(service.hasPermission('USUARIO_ADMIN')).toBe(false);
  });

  it('consulta GET /api/auth/me y actualiza el usuario de la sesión', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesionEsperada));
    const perfilActualizado: BackendUsuarioSesionDto = {
      id: 1,
      nombreCompleto: 'Ana Benitez',
      email: 'user@upc.edu.pe',
      rol: 'ADMINISTRADOR',
      permisos: ['USUARIO_ADMIN', 'CATALOGO_ADMIN'],
    };

    service.me().subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/me`);
    expect(req.request.method).toBe('GET');
    req.flush(perfilActualizado);

    expect(service.user()?.fullName).toBe('Ana Benitez');
    expect(service.roles()).toEqual(['ADMINISTRADOR']);
    expect(service.hasPermission('USUARIO_ADMIN')).toBe(true);
  });

  it('limpia la sesión y vuelve al login al cerrar sesión', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush(backendSesion);

    service.logout();

    expect(service.token).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.roles()).toEqual([]);
    expect(service.permisos()).toEqual([]);
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(APP_CONFIG.sessionStorageKey)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], undefined);
  });

  it('restaura la sesión persistida al arrancar (refresco de página)', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesionEsperada));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const servicioNuevo = TestBed.inject(AuthService);

    expect(servicioNuevo.isAuthenticated()).toBe(true);
    expect(servicioNuevo.token).toBe('abc');
    expect(servicioNuevo.user()?.email).toBe('user@upc.edu.pe');
    expect(servicioNuevo.roles()).toEqual(['COORDINADOR']);
  });

  it('ignora una sesión persistida corrupta', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, 'no-es-json');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const servicioNuevo = TestBed.inject(AuthService);

    expect(servicioNuevo.isAuthenticated()).toBe(false);
    expect(servicioNuevo.user()).toBeNull();
  });
});
