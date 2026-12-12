import { HttpParams, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth-service';
import { APP_CONFIG } from '../../../core/config/app-config';
import {
  BackendEstadoDto,
  BackendPrioridadDto,
  BackendTicketResumenDto,
  BackendUsuarioResumenDto,
} from '../../../core/http/backend-mappers';
import { RolNombre } from '../../../shared/models/usuario';
import { TicketList } from './ticket-list';

describe('TicketList', () => {
  let component: TicketList;
  let fixture: ComponentFixture<TicketList>;
  let httpMock: HttpTestingController;
  const rolesActivos = signal<RolNombre[]>(['COORDINADOR']);

  const base = APP_CONFIG.apiUrl;

  const estadosCatalogo: BackendEstadoDto[] = [
    {
      id: 1,
      codigo: 'NUEVO',
      nombre: 'Nuevo',
      descripcion: null,
      color: '#6B7280',
      orden: 1,
      esInicial: true,
      esFinal: false,
      pausaSla: false,
      esSistema: true,
      activo: true,
    },
    {
      id: 2,
      codigo: 'EN_ANALISIS',
      nombre: 'En analisis',
      descripcion: null,
      color: '#2563EB',
      orden: 2,
      esInicial: false,
      esFinal: false,
      pausaSla: false,
      esSistema: true,
      activo: true,
    },
  ];

  const prioridadesCatalogo: BackendPrioridadDto[] = [
    {
      id: 1,
      nombre: 'Alta',
      nivel: 2,
      tiempoRespuestaMin: 60,
      tiempoResolucionMin: 240,
      descripcion: null,
      activo: true,
    },
    {
      id: 2,
      nombre: 'Media',
      nivel: 3,
      tiempoRespuestaMin: 240,
      tiempoResolucionMin: 1440,
      descripcion: null,
      activo: true,
    },
  ];

  const tecnicosBackend: BackendUsuarioResumenDto[] = [
    {
      id: 2,
      nombreCompleto: 'Luis Torres Vega',
      email: 'tecnico@upc.edu.pe',
      rol: 'TECNICO',
      activo: true,
    },
  ];

  const ticket: BackendTicketResumenDto = {
    id: 1,
    codigo: 'TKT-0001',
    titulo: 'El monitor no enciende',
    estado: { codigo: 'NUEVO', nombre: 'Nuevo', color: '#6B7280' },
    categoria: { id: 1, nombre: 'Hardware' },
    prioridad: { id: 1, nombre: 'Alta', nivel: 2 },
    tecnico: { id: 2, nombre: 'L. Torres' },
    solicitante: { id: 1, nombre: 'M. Quispe' },
    creadoEn: '2026-03-05T10:00:00.000Z',
    actualizadoEn: '2026-03-05T10:00:00.000Z',
    limiteRespuesta: '2026-03-05T11:00:00.000Z',
    limiteResolucion: '2026-03-05T14:00:00.000Z',
    sla: {
      respuestaCumplida: null,
      resolucionCumplida: null,
      respuestaVencida: false,
      resolucionVencida: false,
    },
  };

  /** Responde a las peticiones de catálogos y directorio del primer render. */
  function responderCatalogos(incluirUsuarios = true): void {
    httpMock.expectOne((r) => r.url === `${base}/estados`).flush(estadosCatalogo);
    httpMock.expectOne((r) => r.url === `${base}/prioridades`).flush(prioridadesCatalogo);

    if (incluirUsuarios) {
      httpMock.expectOne((r) => r.url === `${base}/usuarios/tecnicos`).flush(tecnicosBackend);
    }
  }

  /** Responde a la petición del listado con la página indicada. */
  function responderListado(contenido: BackendTicketResumenDto[] = [ticket]): void {
    httpMock.expectOne((r) => r.url === `${base}/tickets`).flush({
      content: contenido,
      page: 0,
      size: 10,
      totalElements: contenido.length,
      totalPages: contenido.length > 0 ? 1 : 0,
    });
  }

  /**
   * Captura la petición del listado que está abierta **y** la responde.
   */
  function capturarListado(contenido: BackendTicketResumenDto[] = [ticket]): {
    params: HttpParams;
  } {
    const req = httpMock.expectOne((r) => r.url === `${base}/tickets`);
    req.flush({
      content: contenido,
      page: 0,
      size: 10,
      totalElements: contenido.length,
      totalPages: contenido.length > 0 ? 1 : 0,
    });

    return { params: req.request.params };
  }

  beforeEach(async () => {
    // Sin este reinicio, el `TestBed` queda instanciado del test anterior y la
    // siguiente configuración falla con "Cannot configure the test module when
    // the test module has already been instantiated".
    TestBed.resetTestingModule();
    rolesActivos.set(['COORDINADOR']);

    await TestBed.configureTestingModule({
      imports: [TicketList],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            roles: rolesActivos,
            hasRole: (...roles: RolNombre[]) => {
              const actuales = rolesActivos().map((rol) => rol.toUpperCase());
              return roles.some((rol) => actuales.includes(rol.toUpperCase()));
            },
          },
        },
      ],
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
      content: [ticket],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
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

    expect(params.get('estado')).toBe('NUEVO');
    expect(params.get('page')).toBe('0');
    expect(params.get('sort')).toBe('creadoEn,desc');
  });

  it('combina el filtro de prioridad y el de técnico', () => {
    fixture.detectChanges();
    responderCatalogos();
    responderListado();

    component['onPrioridad']('1');
    responderListado();

    component['onTecnico']('2');

    const { params } = capturarListado();

    expect(params.get('prioridadId')).toBe('1');
    expect(params.get('tecnicoId')).toBe('2');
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
    httpMock.expectOne((r) => r.url === `${base}/estados`).flush(estadosCatalogo);
    httpMock.expectOne((r) => r.url === `${base}/prioridades`).flush(prioridadesCatalogo);
    httpMock.expectNone((r) => r.url === `${base}/usuarios/tecnicos`);

    responderListado();
  });

  it('no consulta el directorio de tecnicos cuando el usuario tiene rol TECNICO', () => {
    rolesActivos.set(['TECNICO']);
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url === `${base}/estados`).flush(estadosCatalogo);
    httpMock.expectOne((r) => r.url === `${base}/prioridades`).flush(prioridadesCatalogo);
    httpMock.expectNone((r) => r.url === `${base}/usuarios/tecnicos`);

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
