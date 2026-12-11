import { HttpParams, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Estado, Prioridad } from '../../../shared/models/catalogo';
import { TicketResumen } from '../../../shared/models/ticket';
import { Usuario } from '../../../shared/models/usuario';
import { TicketList } from './ticket-list';

describe('TicketList', () => {
  let component: TicketList;
  let fixture: ComponentFixture<TicketList>;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  const estadosCatalogo: Estado[] = [
    { id: 'est-001', nombre: 'Nuevo', activo: true, orden: 1, esFinal: false },
    { id: 'est-002', nombre: 'En análisis', activo: true, orden: 2, esFinal: false },
  ];

  const prioridadesCatalogo: Prioridad[] = [
    { id: 'pri-001', nombre: 'Alta', activo: true, slaHoras: 4 },
    { id: 'pri-002', nombre: 'Media', activo: true, slaHoras: 24 },
  ];

  const usuarios: Usuario[] = [
    {
      id: 'usr-002',
      nombres: 'Luis',
      apellidos: 'Torres Vega',
      correo: 'tecnico@upc.edu.pe',
      rol: 'TECNICO',
      activo: true,
    },
  ];

  const ticket: TicketResumen = {
    id: 'tkt-0001',
    codigo: 'TKT-0001',
    titulo: 'El monitor no enciende',
    estado: 'Nuevo',
    prioridad: { id: 'pri-001', nombre: 'Alta', slaHoras: 4 },
    tecnico: { id: 'usr-002', nombre: 'L. Torres' },
    solicitante: { id: 'usr-001', nombre: 'M. Quispe' },
    slaHoras: 4,
    slaVencido: false,
    creadoEn: '2026-03-05T10:00:00.000Z',
    actualizadoEn: '2026-03-05T10:00:00.000Z',
  };

  /** Responde a las peticiones de catálogos y directorio del primer render. */
  function responderCatalogos(incluirUsuarios = true): void {
    httpMock.expectOne((r) => r.url === `${base}/estados`).flush({ data: estadosCatalogo });
    httpMock.expectOne((r) => r.url === `${base}/prioridades`).flush({ data: prioridadesCatalogo });

    if (incluirUsuarios) {
      httpMock.expectOne((r) => r.url === `${base}/usuarios`).flush({ data: usuarios });
    }
  }

  /** Responde a la petición del listado con la página indicada. */
  function responderListado(contenido: TicketResumen[] = [ticket]): void {
    httpMock.expectOne((r) => r.url === `${base}/tickets`).flush({
      data: {
        content: contenido,
        page: 0,
        size: 10,
        total: contenido.length,
        totalPages: contenido.length > 0 ? 1 : 0,
      },
    });
  }

  /**
   * Captura la petición del listado que está abierta **y** la responde.
   *
   * `expectOne` consume la petición de la cola, así que no puede usarse dos
   * veces sobre la misma: este helper hace las dos cosas de una vez y devuelve
   * la petición para poder inspeccionar sus query params.
   */
  function capturarListado(contenido: TicketResumen[] = [ticket]): {
    params: HttpParams;
  } {
    const req = httpMock.expectOne((r) => r.url === `${base}/tickets`);
    req.flush({
      data: {
        content: contenido,
        page: 0,
        size: 10,
        total: contenido.length,
        totalPages: contenido.length > 0 ? 1 : 0,
      },
    });

    return { params: req.request.params };
  }

  beforeEach(async () => {
    // Sin este reinicio, el `TestBed` queda instanciado del test anterior y la
    // siguiente configuración falla con "Cannot configure the test module when
    // the test module has already been instantiated".
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [TicketList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TicketList);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  /* --------------------------------------------------------------------- */
  /* CP-016: los tres estados                                                */
  /* --------------------------------------------------------------------- */

  it('muestra el estado de carga mientras consulta al servidor', () => {
    fixture.detectChanges();
    responderCatalogos();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-loading-state')).toBeTruthy();
    expect(el.querySelector('app-empty-state')).toBeNull();
    expect(el.querySelector('app-error-state')).toBeNull();

    responderListado();
  });

  it('muestra el estado vacío con la acción de limpiar filtros', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado([]);

    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-empty-state')).toBeTruthy();
    expect(el.textContent).toContain('No hay tickets');
  });

  it('muestra el estado de error con el mensaje del servidor', () => {
    fixture.detectChanges();
    responderCatalogos();

    httpMock.expectOne((r) => r.url === `${base}/tickets`).flush(
      { status: 500, message: 'Error interno del servidor' },
      { status: 500, statusText: 'Server Error' },
    );

    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-error-state')).toBeTruthy();
    expect(el.textContent).toContain('Error interno del servidor');
  });

  it('vuelve a consultar cuando el usuario pulsa Reintentar', () => {
    fixture.detectChanges();
    responderCatalogos();

    httpMock.expectOne((r) => r.url === `${base}/tickets`).flush(
      { status: 500, message: 'Error interno del servidor' },
      { status: 500, statusText: 'Server Error' },
    );
    fixture.detectChanges();

    component['cargar']();

    const req = httpMock.expectOne((r) => r.url === `${base}/tickets`);

    expect(req.request.method).toBe('GET');

    req.flush({
      data: {
        content: [ticket],
        page: 0,
        size: 10,
        total: 1,
        totalPages: 1,
      },
    });
  });

  /* --------------------------------------------------------------------- */
  /* Filtros, paginación y ordenamiento (CP-014 / PM-07)                      */
  /* --------------------------------------------------------------------- */

  it('consulta la primera página con el orden por defecto', () => {
    fixture.detectChanges();
    responderCatalogos();

    const { params } = capturarListado();

    expect(params.get('page')).toBe('0');
    expect(params.get('size')).toBe('10');
    expect(params.get('sort')).toBe('creadoEn,desc');
  });

  it('combina el filtro de estado con la paginación y el orden', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    component['onEstado']('Nuevo');

    const { params } = capturarListado();

    expect(params.get('estado')).toBe('Nuevo');
    expect(params.get('page')).toBe('0');
    expect(params.get('sort')).toBe('creadoEn,desc');
  });

  it('combina el filtro de prioridad y el de técnico', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    component['onPrioridad']('pri-001');
    responderListado();

    component['onTecnico']('usr-002');

    const { params } = capturarListado();

    expect(params.get('prioridad')).toBe('pri-001');
    expect(params.get('tecnicoId')).toBe('usr-002');
  });

  it('envía el rango de fechas en formato ISO', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    component['onDesde'](new Date(2026, 2, 1));
    responderListado();

    component['onHasta'](new Date(2026, 2, 31));

    const { params } = capturarListado();

    expect(params.get('desde')).toBe('2026-03-01');
    expect(params.get('hasta')).toBe('2026-03-31');
  });

  it('pide la página que el usuario selecciona', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    component['onPagina']({ page: 2, size: 25 });

    const { params } = capturarListado();

    expect(params.get('page')).toBe('2');
    expect(params.get('size')).toBe('25');
  });

  it('aplica el orden por columna', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    component['onOrden']({ active: 'codigo', direction: 'asc' });

    const { params } = capturarListado();

    expect(params.get('sort')).toBe('codigo,asc');
  });

  it('limpia los filtros y vuelve a la primera página', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    component['onEstado']('Nuevo');
    responderListado();

    component['limpiarFiltros']();

    const { params } = capturarListado();

    expect(params.has('estado')).toBe(false);
    expect(params.get('page')).toBe('0');
    expect(params.get('sort')).toBe('creadoEn,desc');
  });

  /* --------------------------------------------------------------------- */
  /* Presentación                                                             */
  /* --------------------------------------------------------------------- */

  it('pinta una fila por ticket con estado, prioridad y SLA', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const filas = el.querySelectorAll('tr[mat-row]');

    expect(filas.length).toBe(1);
    expect(el.textContent).toContain('TKT-0001');
    expect(el.querySelector('app-status-chip')).toBeTruthy();
    expect(el.querySelector('app-priority-chip')).toBeTruthy();
    expect(el.querySelector('app-paginator')).toBeTruthy();
  });

  /* --------------------------------------------------------------------- */
  /* Ámbitos: /tickets y /tickets/mios                                       */
  /* --------------------------------------------------------------------- */

  it('ofrece la acción de registrar ticket en la vista personal', () => {
    fixture.componentRef.setInput('ambito', 'mios');
    fixture.detectChanges();

    responderCatalogos(false);
    // La consulta del listado también se dispara en la vista personal.
    capturarListado();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent).toContain('Mis tickets');
    expect(el.textContent).toContain('Nuevo ticket');
  });

  it('no consulta el directorio de usuarios en la vista personal', () => {
    fixture.componentRef.setInput('ambito', 'mios');
    fixture.detectChanges();

    // Sólo se esperan los catálogos: el directorio de usuarios no se pide.
    httpMock.expectOne((r) => r.url === `${base}/estados`).flush({ data: estadosCatalogo });
    httpMock.expectOne((r) => r.url === `${base}/prioridades`).flush({ data: prioridadesCatalogo });
    expect(httpMock.match((r) => r.url === `${base}/usuarios`)).toHaveLength(0);

    responderListado();
  });

  it('muestra el título de la bandeja general en la vista de equipo', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent).toContain('Tickets');
  });
});
