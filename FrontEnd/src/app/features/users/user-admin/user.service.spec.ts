import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // El reinicio explícito deja la prueba independiente del orden en que el
    // runner ejecute los ficheros de prueba.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista el directorio de usuarios', () => {
    service.listarUsuarios().subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`);
    expect(req.request.method).toBe('GET');
    req.flush({ data: [] });
  });

  it('crea un usuario con su rol y su contraseña', () => {
    service
      .crearUsuario({
        nombres: 'Ana',
        apellidos: 'Ríos',
        correo: 'ana@upc.edu.pe',
        password: 'Password123!',
        rolId: 'rol-002',
        activo: true,
      })
      .subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombres: 'Ana',
      apellidos: 'Ríos',
      correo: 'ana@upc.edu.pe',
      password: 'Password123!',
      rolId: 'rol-002',
      activo: true,
    });
    req.flush({ data: { id: 'usr-9' } });
  });

  it('actualiza un usuario', () => {
    service.actualizarUsuario('usr-1', { activo: false }).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios/usr-1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ activo: false });
    req.flush({ data: { id: 'usr-1' } });
  });

  it('lista el catálogo de roles', () => {
    service.listarRoles().subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/roles`);
    expect(req.request.method).toBe('GET');
    req.flush({ data: [] });
  });

  it('normaliza a ApiHttpError el 409 de correo duplicado', () => {
    let mensaje = '';
    let errores: Record<string, string> = {};

    service
      .crearUsuario({
        nombres: 'Ana',
        apellidos: 'Ríos',
        correo: 'ana@upc.edu.pe',
        password: 'Password123!',
        rolId: 'rol-002',
        activo: true,
      })
      .subscribe({
        error: (err) => {
          mensaje = err.message;
          errores = err.errors;
        },
      });

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`).flush(
      {
        status: 409,
        message: 'Ya existe un usuario registrado con el correo ana@upc.edu.pe.',
        errors: { correo: 'Este correo ya está registrado.' },
      },
      { status: 409, statusText: 'Conflict' },
    );

    expect(mensaje).toContain('Ya existe un usuario');
    expect(errores['correo']).toBe('Este correo ya está registrado.');
  });
});
