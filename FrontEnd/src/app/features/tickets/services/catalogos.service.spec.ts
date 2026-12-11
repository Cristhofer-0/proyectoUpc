import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Categoria, Estado, Prioridad } from '../../../shared/models/catalogo';
import { CatalogosService } from './catalogos.service';

describe('CatalogosService', () => {
  let service: CatalogosService;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(CatalogosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista las categorías', () => {
    let categorias: Categoria[] | undefined;

    service.categorias().subscribe((resultado) => (categorias = resultado));

    const req = httpMock.expectOne(`${base}/categorias`);

    expect(req.request.method).toBe('GET');

    req.flush({ data: [{ id: 'cat-001', nombre: 'Hardware', activo: true }] });

    expect(categorias?.[0].nombre).toBe('Hardware');
  });

  it('lista las prioridades con su SLA', () => {
    let prioridades: Prioridad[] | undefined;

    service.prioridades().subscribe((resultado) => (prioridades = resultado));

    httpMock.expectOne(`${base}/prioridades`).flush({
      data: [{ id: 'pri-001', nombre: 'Alta', activo: true, slaHoras: 4 }],
    });

    expect(prioridades?.[0].slaHoras).toBe(4);
  });

  it('lista los estados del ciclo de vida', () => {
    let estados: Estado[] | undefined;

    service.estados().subscribe((resultado) => (estados = resultado));

    httpMock.expectOne(`${base}/estados`).flush({
      data: [{ id: 'est-001', nombre: 'Nuevo', activo: true, orden: 1, esFinal: false }],
    });

    expect(estados?.[0].nombre).toBe('Nuevo');
  });
});
