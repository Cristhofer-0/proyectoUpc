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

  const tecnico: Usuario = {
    id: 'usr-002',
    nombres: 'Luis',
    apellidos: 'Torres Vega',
    correo: 'tecnico@upc.edu.pe',
    rol: 'TECNICO',
    activo: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(DirectorioService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista todos los usuarios cuando no se filtra por rol', () => {
    let usuarios: Usuario[] | undefined;

    service.usuarios().subscribe((resultado) => (usuarios = resultado));

    const req = httpMock.expectOne((r) => r.url === `${base}/usuarios`);

    expect(req.request.params.has('rol')).toBe(false);

    req.flush({ data: [tecnico] });

    expect(usuarios).toHaveLength(1);
  });

  it('filtra por rol cuando se indica', () => {
    service.usuarios('TECNICO').subscribe();

    const req = httpMock.expectOne((r) => r.url === `${base}/usuarios`);

    expect(req.request.params.get('rol')).toBe('TECNICO');

    req.flush({ data: [tecnico] });
  });
});
