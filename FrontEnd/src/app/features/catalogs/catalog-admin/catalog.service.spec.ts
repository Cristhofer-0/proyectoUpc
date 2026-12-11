import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // El reinicio explícito deja la prueba independiente del orden en que el
    // runner ejecute los ficheros de prueba.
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
    req.flush({ data: [] });
  });

  it('crea una categoría', () => {
    service.crearCategoria({ nombre: 'Accesos', activo: true }).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Accesos', activo: true });
    req.flush({ data: { id: 'cat-9', nombre: 'Accesos', activo: true } });
  });

  it('actualiza una categoría', () => {
    service.actualizarCategoria('cat-1', { activo: false }).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias/cat-1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ activo: false });
    req.flush({ data: { id: 'cat-1', nombre: 'Hardware', activo: false } });
  });

  it('lista las prioridades', () => {
    service.listarPrioridades().subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades`);
    expect(req.request.method).toBe('GET');
    req.flush({ data: [] });
  });

  it('crea una prioridad con su SLA', () => {
    service
      .crearPrioridad({ nombre: 'Urgente', activo: true, slaHoras: 2 })
      .subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Urgente', activo: true, slaHoras: 2 });
    req.flush({ data: { id: 'pri-9', nombre: 'Urgente', activo: true, slaHoras: 2 } });
  });

  it('actualiza una prioridad', () => {
    service.actualizarPrioridad('pri-1', { slaHoras: 6 }).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades/pri-1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ slaHoras: 6 });
    req.flush({ data: { id: 'pri-1', nombre: 'Alta', activo: true, slaHoras: 6 } });
  });

  it('lista los estados', () => {
    service.listarEstados().subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados`);
    expect(req.request.method).toBe('GET');
    req.flush({ data: [] });
  });

  it('crea un estado con su orden y su marca de final', () => {
    service
      .crearEstado({ nombre: 'Archivado', activo: true, orden: 8, esFinal: true })
      .subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombre: 'Archivado',
      activo: true,
      orden: 8,
      esFinal: true,
    });
    req.flush({ data: { id: 'est-9', nombre: 'Archivado', activo: true, orden: 8, esFinal: true } });
  });

  it('actualiza un estado', () => {
    service.actualizarEstado('est-1', { orden: 3 }).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados/est-1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ orden: 3 });
    req.flush({ data: { id: 'est-1', nombre: 'Nuevo', activo: true, orden: 3, esFinal: false } });
  });

  it('devuelve la categoría creada al leer el catálogo de nuevo (CP-018)', () => {
    let creadas: string[] = [];

    service.crearCategoria({ nombre: 'Accesos', activo: true }).subscribe((categoria) => {
      creadas = [categoria.nombre];
    });

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush({
      data: { id: 'cat-9', nombre: 'Accesos', activo: true },
    });

    // El catálogo se vuelve a pedir al servidor: la categoría nueva tiene que
    // venir en la respuesta, porque el formulario de registro de tickets
    // consume ese mismo listado (CP-018).
    service.listarCategorias().subscribe((categorias) => {
      creadas = [...creadas, ...categorias.map((categoria) => categoria.nombre)];
    });

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush({
      data: [
        { id: 'cat-1', nombre: 'Hardware', activo: true },
        { id: 'cat-9', nombre: 'Accesos', activo: true },
      ],
    });

    expect(creadas).toEqual(['Accesos', 'Hardware', 'Accesos']);
  });
});
