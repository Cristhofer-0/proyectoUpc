import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CanActivateFn, provideRouter, Router, UrlTree } from '@angular/router';
import { APP_CONFIG } from '../config/app-config';
import { AuthSession } from '../models/auth';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  const executeGuard: CanActivateFn = (...params) =>
    TestBed.runInInjectionContext(() => authGuard(...params));

  const sesion: AuthSession = {
    token: 'abc',
    user: { id: '1', email: 'user@upc.edu.pe', fullName: 'A B', roles: ['SOLICITANTE'] },
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  afterEach(() => localStorage.clear());

  it('permite el acceso con sesión activa', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    expect(executeGuard({} as never, {} as never)).toBe(true);
  });

  it('redirige a /login cuando no hay sesión', () => {
    const result = executeGuard({} as never, {} as never);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('conserva la ruta original en returnUrl al redirigir a /login', () => {
    const result = executeGuard({} as never, { url: '/tickets/tkt-1' } as never);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Ftickets%2Ftkt-1',
    );
  });
});
