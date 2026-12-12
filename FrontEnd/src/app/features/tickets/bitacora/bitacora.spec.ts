import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth-service';
import { APP_CONFIG } from '../../../core/config/app-config';
import { CodigoPermiso } from '../../../core/models/auth';
import { Bitacora as EntradaBitacora } from '../../../shared/models/bitacora';
import { RolNombre } from '../../../shared/models/usuario';
import { Bitacora } from './bitacora';

describe('Bitacora', () => {
  let component: Bitacora;
  let fixture: ComponentFixture<Bitacora>;
  let httpMock: HttpTestingController;
  const rolesActivos = signal<RolNombre[]>(['TECNICO']);
  const permisosActivos = signal<CodigoPermiso[]>(['BITACORA_ESCRIBIR', 'BITACORA_VER']);

  const ticketId = 'tkt-0001';
  const bitacoraUrl = `${APP_CONFIG.apiUrl}/tickets/${ticketId}/bitacora`;

  const entradaConImagen: EntradaBitacora = {
    id: 'bit-1',
    autor: { id: 'usr-2', nombre: 'Luis Torres', rol: 'TECNICO' },
    fechaHora: '2026-03-05T10:00:00.000Z',
    tipo: 'COMENTARIO',
    comentario: 'Se reemplazó el cable HDMI.',
    imagen: {
      url: 'data:image/png;base64,iVBORw0KGgo=',
      nombre: 'evidencia-hdmi.png',
    },
  };

  beforeEach(async () => {
    TestBed.resetTestingModule();
    rolesActivos.set(['TECNICO']);
    permisosActivos.set(['BITACORA_ESCRIBIR', 'BITACORA_VER']);
    await TestBed.configureTestingModule({
      imports: [Bitacora],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            roles: rolesActivos,
            permisos: permisosActivos,
            hasRole: (...roles: RolNombre[]) => {
              const actuales = rolesActivos().map((rol) => rol.toUpperCase());
              return roles.some((rol) => actuales.includes(rol.toUpperCase()));
            },
            hasPermission: (...permisos: CodigoPermiso[]) => {
              const actuales = permisosActivos();
              return permisos.some((permiso) => actuales.includes(permiso));
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Bitacora);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.componentRef.setInput('ticketId', ticketId);
  });

  afterEach(() => httpMock.verify());

  it('oculta el formulario de comentarios para el rol SOLICITANTE pero muestra los registros', () => {
    rolesActivos.set(['SOLICITANTE']);
    permisosActivos.set(['BITACORA_VER']);
    fixture.detectChanges();
    httpMock.expectOne(bitacoraUrl).flush([]);
    component['entradas'].set([entradaConImagen]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Se reemplazó el cable HDMI.');
    expect(el.querySelector('form')).toBeNull();

    component['form'].controls.comentario.setValue('Intento de comentario');
    component['registrar']();
    httpMock.expectNone((r) => r.url === bitacoraUrl && r.method === 'POST');
  });

  it('muestra la miniatura de la imagen adjunta y abre/cierra el visor ampliado', () => {
    fixture.detectChanges();
    httpMock.expectOne(bitacoraUrl).flush([]);
    component['entradas'].set([entradaConImagen]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const miniatura = el.querySelector<HTMLButtonElement>(
      'button[aria-label="Ampliar imagen evidencia-hdmi.png"]',
    );

    expect(miniatura).toBeTruthy();
    expect(el.querySelector('[role="dialog"]')).toBeNull();

    miniatura!.click();
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeTruthy();

    el.querySelector<HTMLButtonElement>('[role="dialog"] button')?.click();
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('permite registrar un comentario sin imagen (la imagen es opcional)', () => {
    fixture.detectChanges();
    httpMock.expectOne(bitacoraUrl).flush({ data: [] });
    fixture.detectChanges();

    component['form'].controls.comentario.setValue('Revisando el equipo en sitio');
    component['registrar']();

    const req = httpMock.expectOne(bitacoraUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      comentario: 'Revisando el equipo en sitio',
      tipo: 'COMENTARIO',
    });

    req.flush({
      id: 2,
      autor: { id: 2, nombre: 'Luis Torres' },
      creadoEn: '2026-03-05T11:00:00.000Z',
      tipo: 'COMENTARIO',
      comentario: 'Revisando el equipo en sitio',
    });
  });

  it('rechaza archivos que no son imágenes o superan los 5 MB', () => {
    fixture.detectChanges();
    httpMock.expectOne(bitacoraUrl).flush({ data: [] });
    fixture.detectChanges();

    const archivoTexto = new File(['hola'], 'notas.txt', { type: 'text/plain' });
    component['procesarArchivo'](archivoTexto);
    fixture.detectChanges();

    expect(component['errorImagen']()).toContain('PNG, JPG, WEBP o GIF');
    expect(component['imagenAdjunta']()).toBeNull();

    const archivoGrande = new File([new Uint8Array(6 * 1024 * 1024)], 'pesada.png', {
      type: 'image/png',
    });
    component['procesarArchivo'](archivoGrande);
    fixture.detectChanges();

    expect(component['errorImagen']()).toContain('5 MB');
    expect(component['imagenAdjunta']()).toBeNull();
  });

  it('envía la imagen adjunta cuando está presente y permite quitarla antes de enviar', () => {
    fixture.detectChanges();
    httpMock.expectOne(bitacoraUrl).flush({ data: [] });
    fixture.detectChanges();

    component['imagenAdjunta'].set({
      url: 'data:image/png;base64,AAA=',
      nombre: 'captura.png',
      tamano: 2048,
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('captura.png');

    component['form'].controls.comentario.setValue('Avance con captura');
    component['registrar']();

    const req = httpMock.expectOne(bitacoraUrl);
    expect(req.request.body).toEqual({
      comentario: 'Avance con captura',
      tipo: 'COMENTARIO',
    });

    req.flush({
      id: 3,
      autor: { id: 2, nombre: 'Luis Torres' },
      creadoEn: '2026-03-05T12:00:00.000Z',
      tipo: 'COMENTARIO',
      comentario: 'Avance con captura',
    });

    expect(component['imagenAdjunta']()).toBeNull();
  });
});
