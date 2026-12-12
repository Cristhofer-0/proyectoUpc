import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../config/app-config';
import { AuthSession } from '../models/auth';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  let httpMock: HttpTestingController;

  const sesion: AuthSession = {
    token: 'abc',
    user: { id: '1', email: 'user@upc.edu.pe', fullName: 'A B', roles: ['SOLICITANTE'] },
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('añade el encabezado Authorization cuando hay token', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    TestBed.inject(HttpClient).get('/api/health').subscribe();

    const req = httpMock.expectOne('/api/health');
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
    req.flush({});
  });

  it('no añade el encabezado Authorization sin token', () => {
    TestBed.inject(HttpClient).get('/api/health').subscribe();

    const req = httpMock.expectOne('/api/health');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('no añade el encabezado Authorization en /api/auth/login aunque exista token', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    TestBed.inject(HttpClient).post('/api/auth/login', {}).subscribe();

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
