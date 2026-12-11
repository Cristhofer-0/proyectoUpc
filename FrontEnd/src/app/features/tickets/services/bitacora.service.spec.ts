import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { ApiHttpError } from '../../../core/http/api-error';
import { Bitacora } from '../../../shared/models/bitacora';
import { BitacoraService } from './bitacora.service';

describe('BitacoraService', () => {
  let service: BitacoraService;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  const entrada: Bitacora = {
    id: 'bit-0001',
    autor: { id: 'usr-002', nombre: 'L. Torres', rol: 'TECNICO' },
    fechaHora: '2026-03-05T10:00:00.000Z',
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
    it('consulta la bitácora del ticket', () => {
      let entradas: Bitacora[] | undefined;

      service.listar('tkt-0001').subscribe((resultado) => (entradas = resultado));

      const req = httpMock.expectOne(`${base}/tickets/tkt-0001/bitacora`);

      expect(req.request.method).toBe('GET');

      req.flush({ data: [entrada], message: '1 intervención(es) registrada(s).' });

      expect(entradas).toHaveLength(1);
      expect(entradas?.[0].autor.nombre).toBe('L. Torres');
    });

    it('propaga el error del servidor', () => {
      let error: ApiHttpError | undefined;

      service.listar('tkt-0001').subscribe({ error: (err) => (error = err as ApiHttpError) });

      httpMock
        .expectOne(`${base}/tickets/tkt-0001/bitacora`)
        .flush({ status: 500, message: 'Error interno' }, { status: 500, statusText: 'Server Error' });

      expect(error?.status).toBe(500);
    });
  });

  describe('registrar', () => {
    it('envía el comentario y el tipo de la intervención', () => {
      let nueva: Bitacora | undefined;

      service
        .registrar('tkt-0001', { comentario: 'Se cambió el cable', tipo: 'COMENTARIO' })
        .subscribe((resultado) => (nueva = resultado));

      const req = httpMock.expectOne(`${base}/tickets/tkt-0001/bitacora`);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ comentario: 'Se cambió el cable', tipo: 'COMENTARIO' });

      req.flush({ data: entrada }, { status: 201, statusText: 'Created' });

      expect(nueva?.comentario).toBe('Se revisó la configuración');
    });

    it('propaga el 400 con el error del campo comentario', () => {
      let error: ApiHttpError | undefined;

      service.registrar('tkt-0001', { comentario: '', tipo: 'COMENTARIO' }).subscribe({
        error: (err) => (error = err as ApiHttpError),
      });

      httpMock.expectOne(`${base}/tickets/tkt-0001/bitacora`).flush(
        {
          status: 400,
          message: 'El comentario no puede estar vacío.',
          errors: { comentario: 'Escribe el avance que quieres registrar.' },
        },
        { status: 400, statusText: 'Bad Request' },
      );

      expect(error?.status).toBe(400);
      expect(error?.errors['comentario']).toBe('Escribe el avance que quieres registrar.');
    });
  });
});
