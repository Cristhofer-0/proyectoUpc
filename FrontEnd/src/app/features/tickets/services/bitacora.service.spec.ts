import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { ApiHttpError } from '../../../core/http/api-error';
import { BackendBitacoraDto } from '../../../core/http/backend-mappers';
import { Bitacora } from '../../../shared/models/bitacora';
import { BitacoraService } from './bitacora.service';

describe('BitacoraService', () => {
  let service: BitacoraService;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  const entradaBackend: BackendBitacoraDto = {
    id: 1,
    autor: { id: 2, nombre: 'L. Torres' },
    creadoEn: '2026-03-05T10:00:00.000Z',
    tipo: 'COMENTARIO',
    comentario: 'Se revisó la configuración',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(BitacoraService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  describe('listar', () => {
    it('consulta la bitácora del ticket y mapea creadoEn a fechaHora', () => {
      let entradas: Bitacora[] | undefined;

      service.listar('1').subscribe((resultado) => (entradas = resultado));

      const req = httpMock.expectOne(`${base}/tickets/1/bitacora`);

      expect(req.request.method).toBe('GET');

      req.flush([entradaBackend]);

      expect(entradas).toHaveLength(1);
      expect(entradas?.[0].id).toBe('1');
      expect(entradas?.[0].autor.nombre).toBe('L. Torres');
      expect(entradas?.[0].fechaHora).toBe('2026-03-05T10:00:00.000Z');
    });

    it('propaga el error del servidor', () => {
      let error: ApiHttpError | undefined;

      service.listar('1').subscribe({ error: (err) => (error = err as ApiHttpError) });

      httpMock
        .expectOne(`${base}/tickets/1/bitacora`)
        .flush({ status: 500, message: 'Error interno' }, { status: 500, statusText: 'Server Error' });

      expect(error?.status).toBe(500);
    });
  });

  describe('registrar', () => {
    it('envía solo tipo y comentario (sin propiedades desconocidas como imagen)', () => {
      let nueva: Bitacora | undefined;

      service
        .registrar('1', {
          comentario: 'Se cambió el cable',
          tipo: 'COMENTARIO',
          imagen: { url: 'data:image/png;base64,AAA', nombre: 'foto.png' },
        })
        .subscribe((resultado) => (nueva = resultado));

      const req = httpMock.expectOne(`${base}/tickets/1/bitacora`);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ tipo: 'COMENTARIO', comentario: 'Se cambió el cable' });

      req.flush(entradaBackend, { status: 201, statusText: 'Created' });

      expect(nueva?.comentario).toBe('Se revisó la configuración');
    });

    it('propaga el 400 con el error del campo comentario en formato array de Spring Boot', () => {
      let error: ApiHttpError | undefined;

      service.registrar('1', { comentario: '', tipo: 'COMENTARIO' }).subscribe({
        error: (err) => (error = err as ApiHttpError),
      });

      httpMock.expectOne(`${base}/tickets/1/bitacora`).flush(
        {
          status: 400,
          code: 'VALIDACION_FALLIDA',
          message: 'Revisa los datos ingresados e intentalo de nuevo.',
          errors: [{ campo: 'comentario', mensaje: 'El comentario es obligatorio.' }],
        },
        { status: 400, statusText: 'Bad Request' },
      );

      expect(error?.status).toBe(400);
      expect(error?.errors['comentario']).toBe('El comentario es obligatorio.');
    });
  });
});
