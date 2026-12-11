import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CanActivateFn, provideRouter, Router, UrlTree } from '@angular/router';
import { APP_CONFIG } from '../config/app-config';
import { AuthSession } from '../models/auth';
import { roleGuard } from './role-guard';

describe('roleGuard', () => {
  const executeGuard: CanActivateFn = (...params) =>
    TestBed.runInInjectionContext(() => roleGuard(...params));

  /** Sesión de un técnico: no puede entrar en las rutas de administración. */
  const sesionTecnico: AuthSession = {
    token: 'abc',
    user: {
      id: '1',
      email: 'tecnico@upc.edu.pe',
      fullName: 'A B',
      roles: ['TECNICO'],
    },
  };

  /** Ruta con los roles exigidos en `data['roles']`. */
  const ruta = (roles: string[]) =>
    ({ data: { roles }, url: '/admin/usuarios' }) as unknown as Parameters<CanActivateFn>[0];

  const estado = { url: '/admin/usuarios' } as unknown as Parameters<CanActivateFn>[1];

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  afterEach(() => localStorage.clear());

  it('permite el acceso si el usuario tiene el rol', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesionTecnico));

    expect(executeGuard(ruta(['TECNICO', 'COORDINADOR']), estado)).toBe(true);
  });

  it('permite el acceso si el usuario tiene uno de los roles exigidos', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesionTecnico));

    expect(executeGuard(ruta(['TECNICO', 'ADMINISTRADOR']), estado)).toBe(true);
  });

  it('redirige a /403 cuando el usuario no tiene el rol', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesionTecnico));

    const result = executeGuard(ruta(['ADMINISTRADOR']), estado);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/403?returnUrl=%2Fadmin%2Fusuarios',
    );
  });

  it('redirige a /login cuando no hay sesión', () => {
    const result = executeGuard(ruta(['ADMINISTRADOR']), estado);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Fadmin%2Fusuarios',
    );
  });

  it('permite el acceso si la ruta no declara roles', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesionTecnico));

    expect(executeGuard(ruta([]), estado)).toBe(true);
  });
});
