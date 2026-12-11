import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiHttpError } from '../../../core/http/api-error';
import { Indicadores } from '../../../shared/models/indicadores';
import { BarChart } from '../../../shared/ui/bar-chart/bar-chart';
import { SerieGrafico, formatearNumero } from '../../../shared/ui/charts/chart-series';
import { DateRangeFilter, RangoFechas } from '../../../shared/ui/date-range-filter/date-range-filter';
import { DonutChart } from '../../../shared/ui/donut-chart/donut-chart';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LineChart } from '../../../shared/ui/line-chart/line-chart';
import { LoadingState } from '../../../shared/ui/loading-state/loading-state';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { PuntoMensual, ReportService } from './report.service';

/** Tarjeta de indicador (KPI) del tablero. */
interface TarjetaKpi {
  /** Nombre del indicador. */
  etiqueta: string;
  /** Valor ya formateado (con su unidad). */
  valor: string;
  /** Texto de apoyo bajo el valor. */
  detalle: string;
  /** Clases de Tailwind del valor, según el tono. */
  clases: string;
}

/**
 * Colores de los estados del flujo, para el gráfico de barras.
 *
 * Son los mismos tonos que usa `app-status-chip`, escritos como
 * `var(--color-…)` porque el SVG los pinta con la propiedad CSS `fill`/`stroke`
 * (los atributos de presentación no admiten `var()`).
 */
const COLOR_ESTADO: Record<string, string> = {
  Nuevo: 'var(--color-status-abierto)',
  'En análisis': 'var(--color-status-en-progreso)',
  'En atención': 'var(--color-priority-media)',
  'En espera de terceros': 'var(--color-text-muted)',
  Resuelto: 'var(--color-status-resuelto)',
  Cerrado: 'var(--color-text)',
  Reabierto: 'var(--color-sla-vencido)',
};

/** Colores de las prioridades, para el gráfico de dona. */
const COLOR_PRIORIDAD: Record<string, string> = {
  Alta: 'var(--color-priority-alta)',
  Media: 'var(--color-priority-media)',
  Baja: 'var(--color-priority-baja)',
};

/**
 * Tablero de **indicadores** de gestión (HU-009, E4).
 *
 * - **Tarjetas de KPI**: total de tickets, % de cumplimiento del SLA, % de
 *   SLA vencido, tiempo medio de primera respuesta y tiempo medio de
 *   resolución.
 * - **Gráficos**: tickets por estado (barras), por prioridad (dona), por
 *   técnico (barras horizontales) y evolución mensual (línea).
 * - **Filtro de rango de fechas** que viaja en todas las peticiones.
 *
 * ## Técnica de los gráficos
 *
 * Los gráficos se renderizan con **ApexCharts** (`ng-apexcharts`) a través de
 * los componentes reutilizables `shared/ui/bar-chart`, `shared/ui/donut-chart`
 * y `shared/ui/line-chart`, conservando la entrada común `SerieGrafico[]`.
 */
@Component({
  selector: 'app-dashboard',
  imports: [
    BarChart,
    DonutChart,
    LineChart,
    DateRangeFilter,
    PageHeader,
    LoadingState,
    ErrorState,
  ],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard implements OnInit {
  private readonly reportes = inject(ReportService);
  private readonly router = inject(Router);

  /** Rango de fechas vigente; viaja en todas las peticiones del tablero. */
  protected readonly rango = signal<RangoFechas>({});

  /** Últimos indicadores recibidos del backend. */
  protected readonly indicadores = signal<Indicadores | null>(null);

  /** `true` mientras se cargan los indicadores. */
  protected readonly cargando = signal(true);

  /** Error de la última carga de indicadores. */
  protected readonly error = signal<string | null>(null);

  /** Evolución mensual de tickets creados. */
  protected readonly evolucion = signal<PuntoMensual[]>([]);

  /** `true` mientras se carga la evolución mensual. */
  protected readonly evolucionCargando = signal(true);

  /** Error de la última carga de la evolución mensual. */
  protected readonly evolucionError = signal<string | null>(null);

  /** Tarjetas de KPI (CP-019: reflejan lo que devuelve el backend). */
  protected readonly kpis = computed<TarjetaKpi[]>(() => {
    const datos = this.indicadores();

    if (!datos) {
      return [];
    }

    return [
      {
        etiqueta: 'Tickets del período',
        valor: String(datos.totalTickets),
        detalle: 'Tickets registrados en el rango seleccionado',
        clases: 'text-text',
      },
      {
        etiqueta: 'Cumplimiento del SLA',
        valor: `${formatearNumero(datos.cumplimientoSlaPorcentaje, 1)} %`,
        detalle: 'Tickets atendidos dentro del plazo comprometido',
        clases: 'text-sla-cumplido',
      },
      {
        etiqueta: 'SLA vencido',
        valor: `${formatearNumero(datos.slaVencidoPorcentaje, 1)} %`,
        detalle: 'Tickets que vencieron sin resolverse',
        clases: 'text-sla-vencido',
      },
      {
        etiqueta: 'Tiempo medio de 1ª respuesta',
        valor: `${formatearNumero(datos.tiempoPromedioPrimeraRespuestaHoras, 2)} h`,
        detalle: 'Desde la creación del ticket hasta la primera respuesta',
        clases: 'text-text',
      },
      {
        etiqueta: 'Tiempo medio de resolución',
        valor: `${formatearNumero(datos.tiempoPromedioResolucionHoras, 2)} h`,
        detalle: 'Desde la creación del ticket hasta su resolución',
        clases: 'text-text',
      },
    ];
  });

  /** Serie del gráfico de tickets por estado. */
  protected readonly seriePorEstado = computed<SerieGrafico[]>(() =>
    (this.indicadores()?.porEstado ?? []).map((conteo) => ({
      etiqueta: conteo.estado,
      valor: conteo.total,
      color: COLOR_ESTADO[conteo.estado],
    })),
  );

  /** Serie del gráfico de tickets por prioridad. */
  protected readonly seriePorPrioridad = computed<SerieGrafico[]>(() =>
    (this.indicadores()?.porPrioridad ?? []).map((conteo) => ({
      etiqueta: conteo.prioridad,
      valor: conteo.total,
      color: COLOR_PRIORIDAD[conteo.prioridad],
    })),
  );

  /** Serie del gráfico de tickets por técnico. */
  protected readonly seriePorTecnico = computed<SerieGrafico[]>(() =>
    (this.indicadores()?.porTecnico ?? []).map((conteo) => ({
      etiqueta: conteo.tecnico,
      valor: conteo.total,
    })),
  );

  /** Serie del gráfico de evolución mensual. */
  protected readonly serieEvolucion = computed<SerieGrafico[]>(() =>
    this.evolucion().map((punto) => ({ etiqueta: punto.etiqueta, valor: punto.total })),
  );

  ngOnInit(): void {
    this.cargarIndicadores();
    this.cargarEvolucion();
  }

  /**
   * Aplica el rango de fechas elegido y vuelve a consultar el tablero.
   *
   * @param rango Rango confirmado por el usuario.
   */
  protected aplicarRango(rango: RangoFechas): void {
    this.rango.set(rango);
    this.cargarIndicadores();
    this.cargarEvolucion();
  }

  /** Navega al listado de tickets filtrado por el estado seleccionado en el gráfico. */
  protected irATicketsPorEstado(estado: string): void {
    this.router.navigate(['/tickets'], { queryParams: { estado } });
  }

  /** Consulta los indicadores del período vigente. */
  private cargarIndicadores(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.reportes.obtenerIndicadores(this.rango()).subscribe({
      next: (indicadores) => {
        this.indicadores.set(indicadores);
        this.cargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.error.set(err.message);
        this.cargando.set(false);
      },
    });
  }

  /** Consulta la evolución mensual del período vigente. */
  private cargarEvolucion(): void {
    this.evolucionCargando.set(true);
    this.evolucionError.set(null);

    this.reportes.obtenerEvolucionMensual(this.rango()).subscribe({
      next: (evolucion) => {
        this.evolucion.set(evolucion);
        this.evolucionCargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.evolucionError.set(err.message);
        this.evolucionCargando.set(false);
      },
    });
  }
}
