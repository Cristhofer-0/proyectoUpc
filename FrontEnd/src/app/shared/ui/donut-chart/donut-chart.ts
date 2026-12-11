import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexChart,
  ApexDataLabels,
  ApexLegend,
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexStroke,
  ApexTooltip,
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

/** Fila formateada de la dona para accesibilidad. */
interface SegmentoResumen {
  etiqueta: string;
  valorTexto: string;
}

/** Opciones calculadas para `apx-chart` en el gráfico de dona. */
export interface OpcionesDonaApex {
  series: ApexNonAxisChartSeries;
  labels: string[];
  colors: string[];
  chart: ApexChart;
  stroke: ApexStroke;
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  legend: ApexLegend;
  tooltip: ApexTooltip;
}

/**
 * Gráfico de dona con **ApexCharts** (`ng-apexcharts`) (HU-009, E4-T2).
 *
 * Muestra el reparto de tickets por **prioridad** usando una serie plana
 * (`number[]`) según las reglas de gráficos circulares de ApexCharts, y expone
 * los datos completos en una tabla `sr-only` para lectores de pantalla.
 */
@Component({
  selector: 'app-donut-chart',
  imports: [ChartComponent],
  templateUrl: './donut-chart.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonutChart {
  /** Datos a representar: una categoría con su valor. */
  readonly datos = input<SerieGrafico[]>([]);

  /** Título accesible del gráfico. */
  readonly titulo = input('Gráfico de dona');

  /** Texto que se muestra en el centro de la dona. */
  readonly textoCentral = input('Total');

  /** Número de decimales con los que se muestran los valores. */
  readonly decimales = input(0);

  /** Indica si el entorno soporta medición SVG para renderizar ApexCharts. */
  protected readonly soportaGrafico = soportaApexCharts();

  /** Total de la serie. */
  protected readonly total = computed(() =>
    this.datos().reduce((suma, dato) => suma + dato.valor, 0),
  );

  /** Segmentos formateados para la tabla accesible. */
  protected readonly segmentos = computed<SegmentoResumen[]>(() => {
    const total = this.total();

    if (total <= 0) {
      return [];
    }

    return this.datos().map((dato) => ({
      etiqueta: dato.etiqueta,
      valorTexto: `${formatearNumero(dato.valor, this.decimales())} (${formatearNumero(
        (dato.valor / total) * 100,
        1,
      )} %)`,
    }));
  });

  /** Configuración reactiva de ApexCharts para el gráfico de dona. */
  protected readonly opciones = computed<OpcionesDonaApex>(() => {
    const datos = this.datos();
    const total = this.total();
    const decimales = this.decimales();
    const textoCentral = this.textoCentral();
    const colorTexto = resolverColorCss('var(--color-text)');
    const colorMuted = resolverColorCss('var(--color-text-muted)');
    const colorSuperficie = resolverColorCss('var(--color-surface)');

    return {
      series: datos.map((dato) => dato.valor),
      labels: datos.map((dato) => dato.etiqueta),
      colors: datos.map((dato, indice) => resolverColorCss(colorDe(dato, indice))),
      chart: {
        type: 'donut',
        height: 280,
        fontFamily: FUENTE_GRAFICOS,
        toolbar: { show: false },
      },
      stroke: {
        width: 2,
        colors: [colorSuperficie],
      },
      plotOptions: {
        pie: {
          donut: {
            size: '68%',
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: '13px',
                color: colorMuted,
              },
              value: {
                show: true,
                fontSize: '22px',
                fontWeight: 700,
                color: colorTexto,
                formatter: (val: string) => formatearNumero(Number(val), decimales),
              },
              total: {
                show: true,
                label: textoCentral,
                fontSize: '12px',
                color: colorMuted,
                formatter: () => formatearNumero(total, decimales),
              },
            },
          },
        },
      },
      dataLabels: { enabled: false },
      legend: {
        position: 'bottom',
        fontSize: '13px',
        labels: { colors: colorTexto },
        markers: { size: 6 },
      },
      tooltip: {
        y: {
          formatter: (val: number) =>
            `${formatearNumero(val, decimales)} (${
              total > 0 ? formatearNumero((val / total) * 100, 1) : '0,0'
            } %)`,
        },
      },
    };
  });
}
