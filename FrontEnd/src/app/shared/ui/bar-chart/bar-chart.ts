import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexGrid,
  ApexLegend,
  ApexPlotOptions,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  ChartComponent,
} from 'ng-apexcharts';
import {
  FUENTE_GRAFICOS,
  SerieGrafico,
  colorDe,
  formatearNumero,
  resolverColorCss,
  soportaApexCharts,
} from '../charts/chart-series';

/** Orientación del gráfico de barras. */
export type OrientacionBarra = 'vertical' | 'horizontal';

/** Opciones calculadas para `apx-chart` en el gráfico de barras. */
export interface OpcionesBarraApex {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  plotOptions: ApexPlotOptions;
  colors: string[];
  dataLabels: ApexDataLabels;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  grid: ApexGrid;
  legend: ApexLegend;
  tooltip: ApexTooltip;
}

/**
 * Gráfico de barras con **ApexCharts** (`ng-apexcharts`) (HU-009, E4-T2).
 *
 * Sirve para los dos gráficos de barras del tablero:
 *
 * - **vertical**: tickets por estado.
 * - **horizontal**: tickets por técnico.
 *
 * Además del gráfico interactivo, los datos se exponen en una tabla `sr-only`
 * para lectores de pantalla.
 */
@Component({
  selector: 'app-bar-chart',
  imports: [ChartComponent],
  templateUrl: './bar-chart.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChart {
  /** Datos a representar: una categoría con su valor. */
  readonly datos = input<SerieGrafico[]>([]);

  /** Orientación de las barras. */
  readonly orientacion = input<OrientacionBarra>('vertical');

  /** Título accesible del gráfico. */
  readonly titulo = input('Gráfico de barras');

  /** Sufijo que se añade al valor (por ejemplo, " tickets"). */
  readonly sufijo = input('');

  /** Número de decimales con los que se muestra el valor. */
  readonly decimales = input(0);

  /** Emite la etiqueta de la barra pulsada (para drill-down). */
  readonly seleccionado = output<string>();

  /** Indica si el entorno soporta medición SVG para renderizar ApexCharts. */
  protected readonly soportaGrafico = soportaApexCharts();

  /** Filas formateadas para la tabla accesible. */
  protected readonly filas = computed(() =>
    this.datos().map((dato) => ({
      etiqueta: dato.etiqueta,
      valorTexto: `${formatearNumero(dato.valor, this.decimales())}${this.sufijo()}`,
    })),
  );

  /** Configuración reactiva de ApexCharts para el gráfico de barras. */
  protected readonly opciones = computed<OpcionesBarraApex>(() => {
    const datos = this.datos();
    const horizontal = this.orientacion() === 'horizontal';
    const decimales = this.decimales();
    const sufijo = this.sufijo();
    const colorTexto = resolverColorCss('var(--color-text)');
    const colorMuted = resolverColorCss('var(--color-text-muted)');
    const colorBorde = resolverColorCss('var(--color-border)');

    const maximo = Math.max(1, ...datos.map((dato) => dato.valor));

    return {
      series: [
        {
          name: this.titulo(),
          data: datos.map((dato) => dato.valor),
        },
      ],
      chart: {
        type: 'bar',
        height: horizontal ? Math.max(220, datos.length * 46 + 56) : 280,
        fontFamily: FUENTE_GRAFICOS,
        toolbar: { show: false },
        animations: { enabled: true, speed: 400 },
        events: {
          dataPointSelection: (_event, _chartContext, config) => {
            const indice = config?.dataPointIndex;
            const etiqueta = typeof indice === 'number' ? datos[indice]?.etiqueta : undefined;
            if (etiqueta) {
              this.seleccionado.emit(etiqueta);
            }
          },
        },
      },
      plotOptions: {
        bar: {
          horizontal,
          distributed: true,
          borderRadius: 6,
          borderRadiusApplication: 'end',
          columnWidth: '52%',
          barHeight: '58%',
          dataLabels: {
            position: 'top',
          },
        },
      },
      colors: datos.map((dato, indice) => resolverColorCss(colorDe(dato, indice))),
      dataLabels: {
        enabled: true,
        textAnchor: horizontal ? 'start' : 'middle',
        offsetX: horizontal ? 8 : 0,
        offsetY: horizontal ? 0 : -22,
        formatter: (val: number) => `${formatearNumero(val, decimales)}${sufijo}`,
        style: {
          fontSize: '12px',
          fontWeight: 600,
          colors: [colorTexto],
        },
      },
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
        max: horizontal ? undefined : Math.ceil(maximo * 1.18),
        labels: {
          style: {
            colors: colorMuted,
            fontSize: '12px',
          },
        },
      },
      grid: {
        borderColor: colorBorde,
        strokeDashArray: 4,
        padding: {
          top: horizontal ? 0 : 12,
          right: horizontal ? 64 : 8,
        },
      },
      legend: { show: false },
      tooltip: {
        y: {
          formatter: (val: number) => `${formatearNumero(val, decimales)}${sufijo}`,
        },
      },
    };
  });
}
