import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Usuario } from '../../../shared/models/usuario';
import { UserAdmin } from './user-admin';
import { UsuarioDialog } from './usuario-dialog';

/** Miembros del componente que la prueba necesita alcanzar. */
interface UserAdminAcceso {
  usuariosListado(): Usuario[];
  cargando(): boolean;
  error(): string | null;
  alternarActivo(usuario: Usuario): void;
  abrirDialogo(usuario?: Usuario): void;
}

describe('UserAdmin', () => {
  let component: UserAdmin;
  let fixture: ComponentFixture<UserAdmin>;
  let httpMock: HttpTestingController;
  let acceso: UserAdminAcceso;

  /** Usuarios de ejemplo que devuelve el servidor. */
  const usuarios: Usuario[] = [
    {
      id: 'usr-1',
      nombres: 'María',
      apellidos: 'Quispe Rojas',
      correo: 'solicitante@upc.edu.pe',
      rol: 'SOLICITANTE',
      rolId: 'rol-001',
      activo: true,
      fechaCreacion: '2026-02-02T08:00:00.000Z',
    },
    {
      id: 'usr-2',
      nombres: 'Carlos',
      apellidos: 'Mendoza Paz',
      correo: 'admin@upc.edu.pe',
      rol: 'ADMINISTRADOR',
      rolId: 'rol-004',
      activo: false,
      fechaCreacion: '2026-02-02T08:00:00.000Z',
    },
  ];

  beforeEach(async () => {
    // El reinicio explícito deja la prueba independiente del orden en que el
    // runner ejecute los ficheros de prueba.
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [UserAdmin],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(UserAdmin);
    component = fixture.componentInstance;
    acceso = component as unknown as UserAdminAcceso;
    httpMock = TestBed.inject(HttpTestingController);
  });

  /** Responde a la petición del directorio de usuarios. */
  function responderUsuarios(lista: Usuario[] = usuarios): void {
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`).flush({ data: lista });
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('pide el directorio de usuarios al backend al iniciar', () => {
    fixture.detectChanges();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`);
  });

  it('muestra el estado de carga mientras consulta', () => {
    fixture.detectChanges();

    expect(acceso.cargando()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando');
  });

  it('pinta los datos de cada usuario', () => {
    fixture.detectChanges();
    responderUsuarios();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('María');
    expect(texto).toContain('solicitante@upc.edu.pe');
    expect(texto).toContain('Solicitante');
    expect(texto).toContain('02/02/2026');
  });

  it('muestra el estado vacío cuando no hay usuarios', () => {
    fixture.detectChanges();
    responderUsuarios([]);

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay usuarios');
  });

  it('muestra el estado de error cuando la consulta falla', () => {
    fixture.detectChanges();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`).flush(
      { status: 500, message: 'El servidor falló' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    fixture.detectChanges();

    expect(acceso.error()).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No se pudo cargar');
  });

  it('desactiva un usuario sin borrarlo del directorio tras confirmar', () => {
    fixture.detectChanges();
    responderUsuarios();

    const dialog = fixture.debugElement.injector.get(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as ReturnType<MatDialog['open']>);

    const botones = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const desactivar = botones.find((boton) => boton.textContent?.includes('Desactivar'));

    desactivar?.click();

    const peticion = httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios/usr-1`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({ activo: false });

    peticion.flush({ data: { ...usuarios[0], activo: false } });
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`).flush({
      data: [{ ...usuarios[0], activo: false }, usuarios[1]],
    });
    fixture.detectChanges();

    expect(acceso.usuariosListado()).toHaveLength(2);
  });

  it('no desactiva el usuario si se cancela la confirmación', () => {
    fixture.detectChanges();
    responderUsuarios();

    const dialog = fixture.debugElement.injector.get(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(false),
    } as ReturnType<MatDialog['open']>);

    const botones = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const desactivar = botones.find((boton) => boton.textContent?.includes('Desactivar'));

    desactivar?.click();

    httpMock.expectNone(`${APP_CONFIG.apiUrl}/usuarios/usr-1`);
  });

  it('vuelve a pedir el directorio al servidor tras guardar en el diálogo', () => {
    fixture.detectChanges();
    responderUsuarios();

    const nuevo: Usuario = {
      id: 'usr-9',
      nombres: 'Ana',
      apellidos: 'Ríos Salazar',
      correo: 'ana@upc.edu.pe',
      rol: 'TECNICO',
      rolId: 'rol-002',
      activo: true,
    };
    // `MatDialogModule` aporta el `MatDialog` al injector del propio
    // componente (standalone), así que hay que espiar **esa** instancia: la
    // del inyector raíz sería otra distinta.
    const dialogo = fixture.componentRef.injector.get(MatDialog);
    const espia = vi.spyOn(dialogo, 'open');
    espia.mockReturnValue({
      afterClosed: () => of(nuevo),
    } as unknown as MatDialogRef<UsuarioDialog>);

    acceso.abrirDialogo();
    fixture.detectChanges();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/usuarios`).flush({ data: [...usuarios, nuevo] });
    fixture.detectChanges();

    expect(espia).toHaveBeenCalled();
    expect(acceso.usuariosListado()).toHaveLength(3);
  });
});
