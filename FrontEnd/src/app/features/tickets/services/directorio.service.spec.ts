import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Usuario } from '../../../shared/models/usuario';
import { DirectorioService } from './directorio.service';

describe('DirectorioService', () => {
  let service: DirectorioService;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(DirectorioService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista todos los usuarios desde GET /api/usuarios paginado cuando no se filtra por rol', () => {
    let usuarios: Usuario[] | undefined;

    service.usuarios().subscribe((resultado) => (usuarios = resultado));

    const req = httpMock.expectOne((r) => r.url === `${base}/usuarios`);

    expect(req.request.params.has('rol')).toBe(false);
    expect(req.request.params.get('size')).toBe('100');

    req.flush({
      content: [
        {
          id: 2,
          nombres: 'Luis',
          apellidos: 'Torres Vega',
          email: 'tecnico@upc.edu.pe',
          rol: 'TECNICO',
          activo: true,
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    });

    expect(usuarios).toHaveLength(1);
    expect(usuarios?.[0].correo).toBe('tecnico@upc.edu.pe');
  });

  it('usa GET /api/usuarios/tecnicos cuando se filtra por TECNICO', () => {
    let tecnicos: Usuario[] | undefined;

    service.usuarios('TECNICO').subscribe((resultado) => (tecnicos = resultado));

    const req = httpMock.expectOne(`${base}/usuarios/tecnicos`);
    expect(req.request.method).toBe('GET');

    req.flush([
      {
        id: 2,
        nombreCompleto: 'Luis Torres Vega',
        email: 'tecnico@upc.edu.pe',
        rol: 'TECNICO',
        activo: true,
      },
    ]);

    expect(tecnicos).toHaveLength(1);
    expect(tecnicos?.[0].nombres).toBe('Luis');
    expect(tecnicos?.[0].apellidos).toBe('Torres Vega');
  });
});
