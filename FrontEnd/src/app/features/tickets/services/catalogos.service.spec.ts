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

    req.flush([{ id: 1, nombre: 'Hardware', descripcion: 'Equipos', activo: true }]);

    expect(categorias?.[0].id).toBe('1');
    expect(categorias?.[0].nombre).toBe('Hardware');
  });

  it('lista las prioridades y convierte tiempoResolucionMin a slaHoras', () => {
    let prioridades: Prioridad[] | undefined;

    service.prioridades().subscribe((resultado) => (prioridades = resultado));

    httpMock.expectOne(`${base}/prioridades`).flush([
      {
        id: 2,
        nombre: 'Alta',
        nivel: 2,
        tiempoRespuestaMin: 60,
        tiempoResolucionMin: 480,
        descripcion: 'Sin alternativa',
        activo: true,
      },
    ]);

    expect(prioridades?.[0].id).toBe('2');
    expect(prioridades?.[0].slaHoras).toBe(8);
  });

  it('lista los estados del ciclo de vida y normaliza el nombre canónico', () => {
    let estados: Estado[] | undefined;

    service.estados().subscribe((resultado) => (estados = resultado));

    httpMock.expectOne(`${base}/estados`).flush([
      {
        id: 2,
        codigo: 'EN_ANALISIS',
        nombre: 'En analisis',
        descripcion: 'Analizando',
        color: '#2563EB',
        orden: 2,
        esInicial: false,
        esFinal: false,
        pausaSla: false,
        esSistema: true,
        activo: true,
      },
    ]);

    expect(estados?.[0].id).toBe('2');
    expect(estados?.[0].codigo).toBe('EN_ANALISIS');
    expect(estados?.[0].nombre).toBe('En análisis');
  });
});
