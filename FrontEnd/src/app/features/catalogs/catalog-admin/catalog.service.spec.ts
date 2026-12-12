import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista las categorías', () => {
    service.listarCategorias().subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('crea una categoría', () => {
    service.crearCategoria({ nombre: 'Accesos', activo: true }).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Accesos', activo: true });
    req.flush({ id: 9, nombre: 'Accesos', descripcion: null, activo: true });
  });

  it('desactiva una categoría mediante DELETE', () => {
    service.desactivarCategoria('1').subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('crea una prioridad enviando tiempoResolucionMin y tiempoRespuestaMin (sin slaHoras)', () => {
    let slaHoras: number | undefined;

    service
      .crearPrioridad({ nombre: 'Urgente', activo: true, slaHoras: 4 })
      .subscribe((prioridad) => (slaHoras = prioridad.slaHoras));

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombre: 'Urgente',
      nivel: 1,
      tiempoResolucionMin: 240,
      tiempoRespuestaMin: 30,
      activo: true,
    });
    expect('slaHoras' in req.request.body).toBe(false);

    req.flush({
      id: 9,
      nombre: 'Urgente',
      nivel: 1,
      tiempoRespuestaMin: 30,
      tiempoResolucionMin: 240,
      descripcion: null,
      activo: true,
    });

    expect(slaHoras).toBe(4);
  });

  it('crea un estado sin enviar esFinal (no admitido por EstadoRequest)', () => {
    service
      .crearEstado({ nombre: 'Archivado', activo: true, orden: 8, esFinal: true })
      .subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombre: 'Archivado',
      activo: true,
      orden: 8,
    });
    expect('esFinal' in req.request.body).toBe(false);

    req.flush({
      id: 9,
      codigo: 'ARCHIVADO',
      nombre: 'Archivado',
      descripcion: null,
      color: null,
      orden: 8,
      esInicial: false,
      esFinal: false,
      pausaSla: false,
      esSistema: false,
      activo: true,
    });
  });

  it('devuelve la categoría creada al leer el catálogo de nuevo (CP-018)', () => {
    let creadas: string[] = [];

    service.crearCategoria({ nombre: 'Accesos', activo: true }).subscribe((categoria) => {
      creadas = [categoria.nombre];
    });

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush({
      id: 9,
      nombre: 'Accesos',
      descripcion: null,
      activo: true,
    });

    service.listarCategorias().subscribe((categorias) => {
      creadas = [...creadas, ...categorias.map((categoria) => categoria.nombre)];
    });

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush([
      { id: 1, nombre: 'Hardware', descripcion: null, activo: true },
      { id: 9, nombre: 'Accesos', descripcion: null, activo: true },
    ]);

    expect(creadas).toEqual(['Accesos', 'Hardware', 'Accesos']);
  });
});
