import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SerieGrafico, colorDe, formatearNumero } from '../charts/chart-series';

/** Segmento de la dona, ya calculado. */
interface Segmento {
  /** Etiqueta de la categoría. */
  etiqueta: string;
  /** Valor de la categoría. */
  valor: number;
  /** Texto del valor con su porcentaje. */
  valorTexto: string;
  /** Porcentaje sobre el total (0-100). */
  porcentaje: number;
  /** Color del segmento. */
  color: string;
  /** Longitud del arco (`stroke-dasharray`). */
  longitud: number;
  /** Desplazamiento acumulado del arco (`stroke-dashoffset`). */
  desplazamiento: number;
}

/** Radio de la dona. */
const RADIO = 84;
/** Grosor del anillo. */
const GROSOR = 30;
/** Centro de la dona dentro del `viewBox`. */
const CENTRO = 120;
/** Circunferencia de la dona (2·π·r). */
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

/**
 * Gráfico de dona en **SVG nativo** (HU-009, E4-T2).
 *
 * Muestra el reparto de tickets por **prioridad**.
 *
 * ## Accesibilidad
 *
 * El SVG es decorativo (`aria-hidden="true"`) y los datos se exponen en una
 * tabla `sr-only` con el valor y el porcentaje de cada categoría.
 *
 * ## Sin librerías
 *
 * El anillo se dibuja con la técnica habitual de `stroke-dasharray` sobre un
 * único `<circle>`: cada segmento es un tramo del circumference desplazado.
 */
@Component({
  selector: 'app-donut-chart',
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

  /** Total de la serie. */
  protected readonly total = computed(() =>
    this.datos().reduce((suma, dato) => suma + dato.valor, 0),
  );

  /** Segmentos de la dona, con su arco ya calculado. */
  protected readonly segmentos = computed<Segmento[]>(() => {
    const total = this.total();

    if (total <= 0) {
      return [];
    }

    let acumulado = 0;

    return this.datos().map((dato, indice) => {
      const longitud = (dato.valor / total) * CIRCUNFERENCIA;
      const segmento: Segmento = {
        etiqueta: dato.etiqueta,
        valor: dato.valor,
        valorTexto: `${formatearNumero(dato.valor, this.decimales())} (${formatearNumero(
          (dato.valor / total) * 100,
          1,
        )} %)`,
        porcentaje: (dato.valor / total) * 100,
        color: colorDe(dato, indice),
        longitud,
        desplazamiento: -acumulado,
      };

      acumulado += longitud;

      return segmento;
    });
  });

  /** `viewBox` del SVG. */
  protected readonly viewBox = '0 0 240 240';

  /** Radio del anillo usado por la pista de fondo. */
  protected readonly radio = RADIO;

  /** Circunferencia del anillo (para el `stroke-dasharray` de la pista). */
  protected readonly circunferencia = CIRCUNFERENCIA;

  /** Texto alternativo del gráfico (resumen de los datos). */
  protected readonly resumen = computed(() => {
    const total = this.total();

    return `${this.titulo()}. Total: ${total}. ${this.segmentos()
      .map((segmento) => `${segmento.etiqueta}: ${segmento.valorTexto}`)
      .join('. ')}`;
  });
}
