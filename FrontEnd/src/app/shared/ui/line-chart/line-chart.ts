import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexMarkers,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  ChartComponent,
} from 'ng-apexcharts';
import {
  FUENTE_GRAFICOS,
  SerieGrafico,
  formatearNumero,
  resolverColorCss,
  soportaApexCharts,
} from '../charts/chart-series';

/** Opciones calculadas para `apx-chart` en el gráfico de evolución. */
export interface OpcionesLineaApex {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  colors: string[];
  stroke: ApexStroke;
  fill: ApexFill;
  markers: ApexMarkers;
  dataLabels: ApexDataLabels;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  grid: ApexGrid;
  tooltip: ApexTooltip;
}

/**
 * Gráfico de evolución temporal con **ApexCharts** (`ng-apexcharts`) (HU-009, E4-T2).
 *
 * Muestra la **evolución mensual** de los tickets creados como un gráfico de
 * área suave con degradado cálido y expone los datos en una tabla `sr-only`.
 */
@Component({
  selector: 'app-line-chart',
  imports: [ChartComponent],
  templateUrl: './line-chart.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChart {
  /** Datos a representar: un punto por mes. */
  readonly datos = input<SerieGrafico[]>([]);

  /** Título accesible del gráfico. */
  readonly titulo = input('Gráfico de líneas');

  /** Sufijo que se añade al valor (por ejemplo, " tickets"). */
  readonly sufijo = input('');

  /** Número de decimales con los que se muestra el valor. */
  readonly decimales = input(0);

  /** Color de la línea. */
  readonly colorLinea = input('var(--color-chart-1)');

  /** Indica si el entorno soporta medición SVG para renderizar ApexCharts. */
  protected readonly soportaGrafico = soportaApexCharts();

  /** Filas formateadas para la tabla accesible. */
  protected readonly filas = computed(() =>
    this.datos().map((dato) => ({
      etiqueta: dato.etiqueta,
      valorTexto: `${formatearNumero(dato.valor, this.decimales())}${this.sufijo()}`,
    })),
  );

  /** Configuración reactiva de ApexCharts para el gráfico de evolución. */
  protected readonly opciones = computed<OpcionesLineaApex>(() => {
    const datos = this.datos();
    const decimales = this.decimales();
    const sufijo = this.sufijo();
    const colorLinea = resolverColorCss(this.colorLinea());
    const colorMuted = resolverColorCss('var(--color-text-muted)');
    const colorBorde = resolverColorCss('var(--color-border)');
    const colorSuperficie = resolverColorCss('var(--color-surface)');

    return {
      series: [
        {
          name: this.titulo(),
          data: datos.map((dato) => dato.valor),
        },
      ],
      chart: {
        type: 'area',
        height: 280,
        fontFamily: FUENTE_GRAFICOS,
        toolbar: { show: false },
        zoom: { enabled: false },
      },
      colors: [colorLinea],
      stroke: {
        curve: 'smooth',
        width: 3,
      },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.3,
          opacityTo: 0.02,
          stops: [0, 95, 100],
        },
      },
      markers: {
        size: 4,
        strokeWidth: 2,
        strokeColors: colorSuperficie,
        hover: { size: 6 },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories: datos.map((dato) => dato.etiqueta),
        labels: {
          style: {
            colors: colorMuted,
            fontSize: '12px',
          },
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        labels: {
          style: {
            colors: colorMuted,
            fontSize: '12px',
          },
          formatter: (val: number) => formatearNumero(val, Number.isInteger(val) ? 0 : 1),
        },
      },
      grid: {
        borderColor: colorBorde,
        strokeDashArray: 4,
      },
      tooltip: {
        y: {
          formatter: (val: number) => `${formatearNumero(val, decimales)}${sufijo}`,
        },
      },
    };
  });
}
