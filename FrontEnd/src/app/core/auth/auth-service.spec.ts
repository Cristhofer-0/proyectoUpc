import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../config/app-config';
import { AuthService } from './auth-service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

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

  it('guarda el token devuelto por el login', () => {
    service.login({ email: 'user@upc.edu.pe', password: '12345678' }).subscribe();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`).flush({
      token: 'abc',
      user: { id: '1', email: 'user@upc.edu.pe', fullName: 'A B', roles: [] },
    });

    expect(service.token).toBe('abc');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('limpia la sesión al cerrar sesión', () => {
    localStorage.setItem(APP_CONFIG.tokenStorageKey, 'abc');

    service.logout();

    expect(service.token).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });
});
