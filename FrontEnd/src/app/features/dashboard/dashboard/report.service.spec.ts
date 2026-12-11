import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Indicadores } from '../../../shared/models/indicadores';
import { TicketResumen } from '../../../shared/models/ticket';
import { ReportService, agruparPorMes, etiquetaMes } from './report.service';

describe('ReportService', () => {
  let service: ReportService;
  let httpMock: HttpTestingController;

  /** Indicadores de ejemplo que devuelve el backend. */
  const indicadores: Indicadores = {
    totalTickets: 13,
    porEstado: [{ estado: 'Nuevo', total: 2 }],
    porPrioridad: [{ prioridad: 'Alta', total: 5 }],
    porTecnico: [{ tecnico: 'L. Torres', total: 9 }],
    tiempoPromedioPrimeraRespuestaHoras: 1.5,
    tiempoPromedioResolucionHoras: 26.4,
    cumplimientoSlaPorcentaje: 84.6,
    slaVencidoPorcentaje: 15.4,
  };

  beforeEach(() => {
    // El reinicio explícito deja la prueba independiente del orden en que el
    // runner ejecute los ficheros de prueba.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('consulta los indicadores sin rango cuando no se indica ninguno', () => {
    service.obtenerIndicadores({}).subscribe();

    const req = httpMock.expectOne(
      (peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`,
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('desde')).toBe(false);
    expect(req.request.params.has('hasta')).toBe(false);
    req.flush({ data: indicadores });
  });

  it('envía el rango de fechas en la consulta de indicadores', () => {
    service.obtenerIndicadores({ desde: '2026-01-01', hasta: '2026-03-31' }).subscribe();

    const req = httpMock.expectOne(
      (peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`,
    );
    expect(req.request.params.get('desde')).toBe('2026-01-01');
    expect(req.request.params.get('hasta')).toBe('2026-03-31');
    req.flush({ data: indicadores });
  });

  it('devuelve los indicadores que devuelve el backend (CP-019)', () => {
    let recibidos: Indicadores | undefined;

    service.obtenerIndicadores({}).subscribe((datos) => (recibidos = datos));

    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`)
      .flush({ data: indicadores });

    expect(recibidos).toEqual(indicadores);
    expect(recibidos?.totalTickets).toBe(13);
    expect(recibidos?.cumplimientoSlaPorcentaje).toBe(84.6);
    expect(recibidos?.slaVencidoPorcentaje).toBe(15.4);
  });

  it('envía el mismo rango de fechas en la petición de la evolución mensual', () => {
    service.obtenerEvolucionMensual({ desde: '2026-01-01', hasta: '2026-03-31' }).subscribe();

    const req = httpMock.expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`);
    expect(req.request.params.get('desde')).toBe('2026-01-01');
    expect(req.request.params.get('hasta')).toBe('2026-03-31');
    req.flush({ data: { content: [], page: 0, size: 500, total: 0, totalPages: 0 } });
  });

  it('reconstruye la evolución mensual a partir de los tickets del período', () => {
    let puntos: { periodo: string; etiqueta: string; total: number }[] = [];

    service.obtenerEvolucionMensual({}).subscribe((datos) => (puntos = datos));

    const tickets: TicketResumen[] = [
      {
        id: 'tkt-1',
        codigo: 'TKT-0001',
        titulo: 'Uno',
        estado: 'Nuevo',
        prioridad: { id: 'pri-001', nombre: 'Alta' },
        tecnico: null,
        solicitante: { id: 'usr-1', nombre: 'M. Quispe' },
        slaHoras: 4,
        slaVencido: false,
        creadoEn: '2026-01-10T08:00:00.000Z',
        actualizadoEn: '2026-01-10T08:00:00.000Z',
      },
      {
        id: 'tkt-2',
        codigo: 'TKT-0002',
        titulo: 'Dos',
        estado: 'Nuevo',
        prioridad: { id: 'pri-001', nombre: 'Alta' },
        tecnico: null,
        solicitante: { id: 'usr-1', nombre: 'M. Quispe' },
        slaHoras: 4,
        slaVencido: false,
        creadoEn: '2026-01-20T08:00:00.000Z',
        actualizadoEn: '2026-01-20T08:00:00.000Z',
      },
      {
        id: 'tkt-3',
        codigo: 'TKT-0003',
        titulo: 'Tres',
        estado: 'Nuevo',
        prioridad: { id: 'pri-001', nombre: 'Alta' },
        tecnico: null,
        solicitante: { id: 'usr-1', nombre: 'M. Quispe' },
        slaHoras: 4,
        slaVencido: false,
        creadoEn: '2026-02-05T08:00:00.000Z',
        actualizadoEn: '2026-02-05T08:00:00.000Z',
      },
    ];

    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`)
      .flush({
        data: { content: tickets, page: 0, size: 500, total: 3, totalPages: 1 },
      });

    expect(puntos).toEqual([
      { periodo: '2026-01', etiqueta: 'ene 26', total: 2 },
      { periodo: '2026-02', etiqueta: 'feb 26', total: 1 },
    ]);
  });

  it('agrupa los tickets por mes de creación', () => {
    const tickets = [
      { creadoEn: '2026-03-01T00:00:00.000Z' },
      { creadoEn: '2026-03-15T00:00:00.000Z' },
      { creadoEn: '2026-04-01T00:00:00.000Z' },
    ] as unknown as TicketResumen[];

    expect(agruparPorMes(tickets)).toEqual([
      { periodo: '2026-03', etiqueta: 'mar 26', total: 2 },
      { periodo: '2026-04', etiqueta: 'abr 26', total: 1 },
    ]);
  });

  it('traduce el periodo a una etiqueta legible', () => {
    expect(etiquetaMes('2026-12')).toBe('dic 26');
    expect(etiquetaMes('2026-01')).toBe('ene 26');
  });
});
