import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../config/app-config';
import { ApiService } from './api-service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('antepone la URL base de la API', () => {
    service.get<{ ok: boolean }>('/health').subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/health`);
    expect(req.request.method).toBe('GET');
    req.flush({ ok: true });
  });

  it('normaliza las rutas que no empiezan con slash', () => {
    service.get('/health').subscribe();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/health`).flush({});
  });

  it('envía el cuerpo en las peticiones POST', () => {
    const body = { email: 'user@upc.edu.pe' };

    service.post('/auth/login', body).subscribe();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });
});
