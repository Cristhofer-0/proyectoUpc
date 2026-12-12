import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../../core/config/app-config';
import { BackendIndicadoresDto } from '../../../core/http/backend-mappers';
import { RangoFechas } from '../../../shared/ui/date-range-filter/date-range-filter';
import { Dashboard } from './dashboard';

/** Miembros del componente que la prueba necesita alcanzar. */
interface DashboardAcceso {
  rango(): RangoFechas;
  aplicarRango(rango: RangoFechas): void;
  kpis(): { etiqueta: string; valor: string }[];
}

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let httpMock: HttpTestingController;
  let acceso: DashboardAcceso;

  /** Indicadores de ejemplo que devuelve el backend (`IndicadoresDTO`). */
  const indicadores: BackendIndicadoresDto = {
    periodo: { desde: '2026-01-01', hasta: '2026-03-31' },
    totalTickets: 13,
    sinAsignar: 2,
    porEstado: [
      { codigo: 'NUEVO', nombre: 'Nuevo', total: 2 },
      { codigo: 'CERRADO', nombre: 'Cerrado', total: 3 },
    ],
    porPrioridad: [
      { id: 1, nombre: 'Alta', total: 5 },
      { id: 2, nombre: 'Media', total: 8 },
    ],
    porTecnico: [{ tecnicoId: 1, nombre: 'L. Torres', total: 9, abiertos: 4 }],
    tiempoPromedioPrimeraRespuestaMin: 90,
    tiempoPromedioResolucionMin: 1584,
    sla: {
      respuesta: { porcentajeCumplimiento: 90, porcentajeVencimiento: 10 },
      resolucion: { porcentajeCumplimiento: 84.6, porcentajeVencimiento: 15.4 },
    },
  };

  beforeEach(async () => {
    // El reinicio explícito deja la prueba independiente del orden en que el
    // runner ejecute los ficheros de prueba.
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    acceso = component as unknown as DashboardAcceso;
    httpMock = TestBed.inject(HttpTestingController);
  });

  /** Responde a las dos peticiones que dispara el tablero al cargar. */
  function responderTablero(): void {
    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`)
      .flush(indicadores);
    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`)
      .flush({
        content: [
          {
            id: 1,
            codigo: 'TKT-0001',
            titulo: 'Uno',
            estado: { codigo: 'NUEVO', nombre: 'Nuevo', color: '#6B7280' },
            categoria: { id: 1, nombre: 'Hardware' },
            prioridad: { id: 1, nombre: 'Alta', nivel: 2 },
            tecnico: null,
            solicitante: { id: 1, nombre: 'M. Quispe' },
            creadoEn: '2026-01-10T08:00:00.000Z',
            actualizadoEn: '2026-01-10T08:00:00.000Z',
            limiteRespuesta: null,
            limiteResolucion: null,
            sla: null,
          },
        ],
        page: 0,
        size: 100,
        totalElements: 1,
        totalPages: 1,
      });
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('consulta los indicadores y la evolución al cargar', () => {
    fixture.detectChanges();

    httpMock.expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`);
    httpMock.expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`);
  });

  it('muestra el estado de carga mientras consulta', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando indicadores');
  });

  it('las tarjetas reflejan los totales y porcentajes del backend (CP-019)', () => {
    fixture.detectChanges();
    responderTablero();

    const valores = acceso.kpis().map((kpi) => kpi.valor);

    expect(valores).toContain('13');
    expect(valores).toContain('84,6 %');
    expect(valores).toContain('15,4 %');
    expect(valores).toContain('1,50 h');
    expect(valores).toContain('26,40 h');
  });

  it('el texto de la pantalla muestra los mismos valores (CP-019)', () => {
    fixture.detectChanges();
    responderTablero();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('13');
    expect(texto).toContain('84,6 %');
    expect(texto).toContain('15,4 %');
    expect(texto).toContain('1,50 h');
    expect(texto).toContain('26,40 h');
  });

  it('pinta los cuatro gráficos del tablero', () => {
    fixture.detectChanges();
    responderTablero();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('app-bar-chart').length).toBe(2);
    expect(el.querySelectorAll('app-donut-chart').length).toBe(1);
    expect(el.querySelectorAll('app-line-chart').length).toBe(1);
  });

  it('muestra el estado de error cuando la consulta de indicadores falla', () => {
    fixture.detectChanges();

    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`)
      .flush(
        { status: 500, message: 'El servidor falló' },
        { status: 500, statusText: 'Internal Server Error' },
      );
    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`)
      .flush({ data: { content: [], page: 0, size: 500, total: 0, totalPages: 0 } });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se pudieron cargar los indicadores',
    );
  });

  it('el rango de fechas viaja en todas las peticiones del tablero (E4-T3)', () => {
    fixture.detectChanges();
    responderTablero();

    acceso.aplicarRango({ desde: '2026-01-01', hasta: '2026-03-31' });

    const indicadoresReq = httpMock.expectOne(
      (peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`,
    );
    expect(indicadoresReq.request.params.get('desde')).toBe('2026-01-01');
    expect(indicadoresReq.request.params.get('hasta')).toBe('2026-03-31');

    const ticketsReq = httpMock.expectOne(
      (peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`,
    );
    expect(ticketsReq.request.params.get('desde')).toBe('2026-01-01');
    expect(ticketsReq.request.params.get('hasta')).toBe('2026-03-31');

    indicadoresReq.flush({ data: indicadores });
    ticketsReq.flush({ data: { content: [], page: 0, size: 500, total: 0, totalPages: 0 } });
    fixture.detectChanges();

    expect(acceso.rango()).toEqual({ desde: '2026-01-01', hasta: '2026-03-31' });
  });

  it('los gráficos se recalculan cuando cambia el rango', () => {
    fixture.detectChanges();
    responderTablero();

    acceso.aplicarRango({ desde: '2026-02-01' });

    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/reportes/indicadores`)
      .flush({ data: indicadores });
    httpMock
      .expectOne((peticion) => peticion.url === `${APP_CONFIG.apiUrl}/tickets`)
      .flush({ data: { content: [], page: 0, size: 500, total: 0, totalPages: 0 } });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('app-bar-chart').length).toBe(2);
    expect(el.textContent).toContain('84,6 %');
  });
});
