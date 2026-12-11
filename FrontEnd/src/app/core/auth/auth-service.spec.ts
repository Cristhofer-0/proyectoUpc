import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { APP_CONFIG } from '../config/app-config';
import { AuthSession } from '../models/auth';
import { AuthService } from './auth-service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  /** Sesión de ejemplo: token + usuario con dos roles. */
  const sesion: AuthSession = {
    token: 'abc',
    user: {
      id: '1',
      email: 'user@upc.edu.pe',
      fullName: 'A B',
      roles: ['TECNICO', 'COORDINADOR'],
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

  it('guarda el token, el usuario y sus roles al iniciar sesión', () => {
    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush({ data: sesion });

    expect(service.token).toBe('abc');
    expect(service.user()?.fullName).toBe('A B');
    expect(service.roles()).toEqual(['TECNICO', 'COORDINADOR']);
    expect(service.isAuthenticated()).toBe(true);
  });

  it('persiste la sesión en localStorage para sobrevivir a un refresco', () => {
    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush({ data: sesion });

    expect(JSON.parse(localStorage.getItem(APP_CONFIG.sessionStorageKey) ?? 'null')).toEqual(sesion);
  });

  it('reconoce los roles del usuario', () => {
    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush({ data: sesion });

    expect(service.hasRole('TECNICO')).toBe(true);
    expect(service.hasRole('COORDINADOR')).toBe(true);
    expect(service.hasRole('ADMINISTRADOR')).toBe(false);
    expect(service.hasRole('ADMINISTRADOR', 'COORDINADOR')).toBe(true);
  });

  it('limpia la sesión y vuelve al login al cerrar sesión', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush({ data: sesion });

    service.logout();

    expect(service.token).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.roles()).toEqual([]);
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(APP_CONFIG.sessionStorageKey)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], undefined);
  });

  it('restaura la sesión persistida al arrancar (refresco de página)', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    // Simula el refresco: se reconstruye el inyector y, con él, el servicio.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const servicioNuevo = TestBed.inject(AuthService);

    expect(servicioNuevo.isAuthenticated()).toBe(true);
    expect(servicioNuevo.token).toBe('abc');
    expect(servicioNuevo.user()?.email).toBe('user@upc.edu.pe');
    expect(servicioNuevo.roles()).toEqual(['TECNICO', 'COORDINADOR']);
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
