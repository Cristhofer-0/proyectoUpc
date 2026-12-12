import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { BackendIndicadoresDto, BackendTicketResumenDto } from '../../../core/http/backend-mappers';
import { Indicadores } from '../../../shared/models/indicadores';
import { TicketResumen } from '../../../shared/models/ticket';
import { ReportService, agruparPorMes, etiquetaMes } from './report.service';

describe('ReportService', () => {
  let service: ReportService;
  let httpMock: HttpTestingController;

  /** Respuesta real de GET /api/reportes/indicadores (IndicadoresDTO). */
  const indicadoresBackend: BackendIndicadoresDto = {
    periodo: { desde: '2026-01-01', hasta: '2026-03-31' },
    totalTickets: 13,
    sinAsignar: 2,
    porEstado: [{ codigo: 'NUEVO', nombre: 'Nuevo', total: 2 }],
    porPrioridad: [{ id: 2, nombre: 'Alta', total: 5 }],
    porTecnico: [{ tecnicoId: 3, nombre: 'L. Torres', total: 9, abiertos: 4 }],
    tiempoPromedioPrimeraRespuestaMin: 90,
    tiempoPromedioResolucionMin: 1584,
    sla: {
      respuesta: { porcentajeCumplimiento: 90, porcentajeVencimiento: 10 },
      resolucion: { porcentajeCumplimiento: 84.6, porcentajeVencimiento: 15.4 },
    },
  };

  beforeEach(() => {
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
    req.flush(indicadoresBackend);
  });

  it('envía el rango de fechas en la consulta de indicadores', () => {
    service.obtenerIndicadores({ desde: '2026-01-01', hasta: '2026-03-31' }).subscribe();

    const req = httpMock.expectOne(
      (peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`,
    );
    expect(req.request.params.get('desde')).toBe('2026-01-01');
    expect(req.request.params.get('hasta')).toBe('2026-03-31');
    req.flush(indicadoresBackend);
  });

  it('mapea IndicadoresDTO (minutos -> horas y sla.resolucion) (CP-019)', () => {
    let recibidos: Indicadores | undefined;

    service.obtenerIndicadores({}).subscribe((datos) => (recibidos = datos));

    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`)
      .flush(indicadoresBackend);

    expect(recibidos).toEqual({
      totalTickets: 13,
      porEstado: [{ estado: 'Nuevo', total: 2 }],
      porPrioridad: [{ prioridad: 'Alta', total: 5 }],
      porTecnico: [{ tecnico: 'L. Torres', total: 9 }],
      tiempoPromedioPrimeraRespuestaHoras: 1.5,
      tiempoPromedioResolucionHoras: 26.4,
      cumplimientoSlaPorcentaje: 84.6,
      slaVencidoPorcentaje: 15.4,
    });
  });

  it('envía el rango de fechas y size=100 (límite máximo del backend) en la evolución mensual', () => {
    service.obtenerEvolucionMensual({ desde: '2026-01-01', hasta: '2026-03-31' }).subscribe();

    const req = httpMock.expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`);
    expect(req.request.params.get('desde')).toBe('2026-01-01');
    expect(req.request.params.get('hasta')).toBe('2026-03-31');
    expect(req.request.params.get('size')).toBe('100');
    req.flush({ content: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
  });

  it('reconstruye la evolución mensual a partir de los tickets del período', () => {
    let puntos: { periodo: string; etiqueta: string; total: number }[] = [];

    service.obtenerEvolucionMensual({}).subscribe((datos) => (puntos = datos));

    const baseTicket = (id: number, creadoEn: string): BackendTicketResumenDto => ({
      id,
      codigo: `TKT-000${id}`,
      titulo: `Ticket ${id}`,
      estado: { codigo: 'NUEVO', nombre: 'Nuevo', color: '#6B7280' },
      categoria: { id: 1, nombre: 'Hardware' },
      prioridad: { id: 2, nombre: 'Alta', nivel: 2 },
      solicitante: { id: 1, nombre: 'M. Quispe' },
      tecnico: null,
      creadoEn,
      actualizadoEn: creadoEn,
      limiteRespuesta: null,
      limiteResolucion: null,
      sla: null,
    });

    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`)
      .flush({
        content: [
          baseTicket(1, '2026-01-10T08:00:00.000Z'),
          baseTicket(2, '2026-01-20T08:00:00.000Z'),
          baseTicket(3, '2026-02-05T08:00:00.000Z'),
        ],
        page: 0,
        size: 100,
        totalElements: 3,
        totalPages: 1,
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
