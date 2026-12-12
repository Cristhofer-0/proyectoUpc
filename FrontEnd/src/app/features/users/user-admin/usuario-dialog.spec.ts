import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Rol } from '../../../shared/models/usuario';
import { UsuarioDialog } from './usuario-dialog';

/** Miembros del componente que la prueba necesita alcanzar. */
interface UsuarioDialogAcceso {
  /** Catálogo de roles cargado en el desplegable. */
  roles(): Rol[];
  /** Formulario del diálogo (para rellenarlo sin teclear). */
  formulario: { patchValue(valores: Record<string, string | boolean>): void };
}

describe('UsuarioDialog', () => {
  let component: UsuarioDialog;
  let fixture: ComponentFixture<UsuarioDialog>;
  let httpMock: HttpTestingController;
  let acceso: UsuarioDialogAcceso;

  /** Cierra el diálogo (no hay ventana real en la prueba). */
  const cerrar = vi.fn();

  beforeEach(async () => {
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [UsuarioDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: { modo: 'crear' } },
        {
          provide: MatDialogRef,
          useValue: { close: cerrar } as unknown as MatDialogRef<UsuarioDialog>,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsuarioDialog);
    component = fixture.componentInstance;
    acceso = component as unknown as UsuarioDialogAcceso;
    httpMock = TestBed.inject(HttpTestingController);
    cerrar.mockClear();
    fixture.detectChanges();

    // El diálogo carga el catálogo de roles para el desplegable (`GET /api/usuarios/roles`).
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios/roles`).flush([
      { id: 1, codigo: 'SOLICITANTE', nombre: 'Solicitante', descripcion: 'Registra tickets' },
      { id: 2, codigo: 'TECNICO', nombre: 'Tecnico', descripcion: 'Atiende tickets' },
    ]);
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('pide la contraseña en el alta', () => {
    const campos = (fixture.nativeElement as HTMLElement).querySelectorAll('input[type="password"]');

    expect(campos.length).toBe(1);
  });

  it('carga el catálogo de roles del backend', () => {
    expect(acceso.roles().map((rol) => rol.nombre)).toEqual(['SOLICITANTE', 'TECNICO']);
  });

  it('envía el usuario al backend con su rol', () => {
    acceso.formulario.patchValue({
      nombres: 'Ana',
      apellidos: 'Ríos Salazar',
      correo: 'ana@upc.edu.pe',
      password: 'Password123!',
      rolId: '2',
      activo: true,
    });
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    const peticion = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      nombres: 'Ana',
      apellidos: 'Ríos Salazar',
      correo: 'ana@upc.edu.pe',
      password: 'Password123!',
      rolId: 2,
      activo: true,
    });

    peticion.flush({
      id: 9,
      nombres: 'Ana',
      apellidos: 'Ríos Salazar',
      email: 'ana@upc.edu.pe',
      rol: 'TECNICO',
      activo: true,
    });

    expect(cerrar).toHaveBeenCalled();
  });

  it('pinta el error del correo duplicado en el campo correo (CP-011)', () => {
    acceso.formulario.patchValue({
      nombres: 'Ana',
      apellidos: 'Ríos Salazar',
      correo: 'ana@upc.edu.pe',
      password: 'Password123!',
      rolId: '2',
      activo: true,
    });
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`).flush(
      {
        status: 409,
        code: 'CORREO_DUPLICADO',
        message: 'Ya existe un usuario registrado con el correo ana@upc.edu.pe.',
        errors: [{ campo: 'correo', mensaje: 'Este correo ya está registrado.' }],
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    const errores = (fixture.nativeElement as HTMLElement).querySelectorAll('mat-error');

    expect(errores.length).toBe(1);
    expect(errores[0].textContent).toContain('Este correo ya está registrado.');
    expect(cerrar).not.toHaveBeenCalled();
  });

  it('no envía nada si el formulario está vacío', () => {
    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );

    boton?.click();

    httpMock.expectNone(() => true);
    expect(cerrar).not.toHaveBeenCalled();
  });
});
