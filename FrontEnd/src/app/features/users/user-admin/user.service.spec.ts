import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista el directorio de usuarios desde PaginaResultado', () => {
    let correos: string[] = [];

    service.listarUsuarios().subscribe((usuarios) => {
      correos = usuarios.map((u) => u.correo);
    });

    const req = httpMock.expectOne((r) => r.url === `${APP_CONFIG.apiUrl}/usuarios`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('size')).toBe('100');
    req.flush({
      content: [
        {
          id: 1,
          nombres: 'Ana',
          apellidos: 'Ríos',
          email: 'ana@upc.edu.pe',
          rol: 'TECNICO',
          activo: true,
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    });

    expect(correos).toEqual(['ana@upc.edu.pe']);
  });

  it('crea un usuario enviando rolId numérico', () => {
    service
      .crearUsuario({
        nombres: 'Ana',
        apellidos: 'Ríos',
        correo: 'ana@upc.edu.pe',
        password: 'Password123!',
        rolId: '2',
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
      rolId: 2,
      activo: true,
    });
    req.flush({
      id: 9,
      nombres: 'Ana',
      apellidos: 'Ríos',
      email: 'ana@upc.edu.pe',
      rol: 'TECNICO',
      activo: true,
    });
  });

  it('actualiza un usuario', () => {
    service.actualizarUsuario('1', { activo: false }).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ activo: false });
    req.flush({
      id: 1,
      nombres: 'Ana',
      apellidos: 'Ríos',
      email: 'ana@upc.edu.pe',
      rol: 'TECNICO',
      activo: false,
    });
  });

  it('desactiva un usuario mediante DELETE', () => {
    service.desactivarUsuario('1').subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('lista el catálogo de roles desde GET /api/usuarios/roles', () => {
    let nombres: string[] = [];

    service.listarRoles().subscribe((roles) => {
      nombres = roles.map((r) => r.nombre);
    });

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios/roles`);
    expect(req.request.method).toBe('GET');
    req.flush([
      { id: 1, codigo: 'SOLICITANTE', nombre: 'Solicitante', descripcion: 'Registra tickets' },
      { id: 2, codigo: 'TECNICO', nombre: 'Tecnico', descripcion: 'Atiende tickets' },
    ]);

    expect(nombres).toEqual(['SOLICITANTE', 'TECNICO']);
  });

  it('normaliza a ApiHttpError el 409 de correo duplicado con errors en array', () => {
    let mensaje = '';
    let errores: Record<string, string> = {};

    service
      .crearUsuario({
        nombres: 'Ana',
        apellidos: 'Ríos',
        correo: 'ana@upc.edu.pe',
        password: 'Password123!',
        rolId: '2',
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
        code: 'CORREO_DUPLICADO',
        message: 'Ya existe un usuario registrado con el correo ana@upc.edu.pe.',
        errors: [{ campo: 'correo', mensaje: 'Este correo ya está registrado.' }],
      },
      { status: 409, statusText: 'Conflict' },
    );

    expect(mensaje).toContain('Ya existe un usuario');
    expect(errores['correo']).toBe('Este correo ya está registrado.');
  });
});
