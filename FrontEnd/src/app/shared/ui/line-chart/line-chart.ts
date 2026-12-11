import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SerieGrafico, colorDe, formatearNumero, recortar } from '../charts/chart-series';

/** Punto de la línea, ya posicionado dentro del lienzo. */
interface Punto {
  /** Etiqueta de la categoría (mes). */
  etiqueta: string;
  /** Etiqueta recortada para el eje horizontal. */
  etiquetaCorta: string;
  /** Valor de la categoría. */
  valor: number;
  /** Valor formateado. */
  valorTexto: string;
  /** Color del trazo. */
  color: string;
  /** Coordenadas del punto. */
  x: number;
  y: number;
}

/** Marca de la escala de valores. */
interface MarcaEje {
  /** Valor de la marca. */
  valor: number;
  /** Texto de la marca. */
  texto: string;
  /** Coordenada vertical de la línea. */
  y: number;
}

/** Ancho del lienzo del gráfico (coordenadas del `viewBox`). */
const ANCHO = 640;
/** Alto del lienzo. */
const ALTO = 260;
/** Margen izquierdo (eje de valores). */
const MARGEN_IZQUIERDO = 44;
/** Margen derecho. */
const MARGEN_DERECHO = 16;
/** Margen superior. */
const MARGEN_SUPERIOR = 20;
/** Margen inferior (etiquetas de mes). */
const MARGEN_INFERIOR = 44;
/** Longitud máxima de la etiqueta de un mes. */
const LARGO_ETIQUETA = 8;

/**
 * Gráfico de líneas en **SVG nativo** (HU-009, E4-T2).
 *
 * Muestra la **evolución mensual** de los tickets creados.
 *
 * ## Accesibilidad
 *
 * El SVG es decorativo (`aria-hidden="true"`) y los datos se exponen en una
 * tabla `sr-only`.
 *
 * ## Sin librerías
 *
 * La línea se calcula en TypeScript (coordenadas de cada punto) y se pinta con
 * un `<polyline>` y un `<polygon>` de área.
 */
@Component({
  selector: 'app-line-chart',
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
  readonly colorLinea = input('#1d4ed8');

  /** Valor máximo de la escala (nunca menor que 1). */
  protected readonly maximo = computed(() => Math.max(1, ...this.datos().map((d) => d.valor)));

  /** Marcas de la rejilla (0, 25 %, 50 %, 75 % y 100 % del máximo). */
  protected readonly marcas = computed<MarcaEje[]>(() => {
    const maximo = this.maximo();
    const alturaGrafico = ALTO - MARGEN_SUPERIOR - MARGEN_INFERIOR;
    const base = MARGEN_SUPERIOR + alturaGrafico;

    return [0, 0.25, 0.5, 0.75, 1].map((factor) => {
      const valor = maximo * factor;

      return {
        valor,
        texto: formatearNumero(valor, Number.isInteger(valor) ? 0 : 1),
        y: base - (valor / maximo) * alturaGrafico,
      };
    });
  });

  /** Puntos de la línea, ya posicionados. */
  protected readonly puntos = computed<Punto[]>(() => {
    const datos = this.datos();

    if (datos.length === 0) {
      return [];
    }

    const anchoGrafico = ANCHO - MARGEN_IZQUIERDO - MARGEN_DERECHO;
    const alturaGrafico = ALTO - MARGEN_SUPERIOR - MARGEN_INFERIOR;
    const base = MARGEN_SUPERIOR + alturaGrafico;
    const maximo = this.maximo();
    const paso = datos.length > 1 ? anchoGrafico / (datos.length - 1) : 0;

    return datos.map((dato, indice) => ({
      etiqueta: dato.etiqueta,
      etiquetaCorta: recortar(dato.etiqueta, LARGO_ETIQUETA),
      valor: dato.valor,
      valorTexto: `${formatearNumero(dato.valor, this.decimales())}${this.sufijo()}`,
      color: colorDe(dato, indice),
      x:
        datos.length > 1
          ? MARGEN_IZQUIERDO + indice * paso
          : MARGEN_IZQUIERDO + anchoGrafico / 2,
      y: base - (dato.valor / maximo) * alturaGrafico,
    }));
  });

  /** Trazo de la línea (atributo `points` del `polyline`). */
  protected readonly trazo = computed(() =>
    this.puntos()
      .map((punto) => `${punto.x},${punto.y}`)
      .join(' '),
  );

  /** Polígono del área bajo la línea. */
  protected readonly area = computed(() => {
    const puntos = this.puntos();

    if (puntos.length === 0) {
      return '';
    }

    const base = MARGEN_SUPERIOR + (ALTO - MARGEN_SUPERIOR - MARGEN_INFERIOR);
    const arriba = puntos.map((punto) => `${punto.x},${punto.y}`).join(' ');
    const abajo = puntos
      .slice()
      .reverse()
      .map((punto) => `${punto.x},${base}`)
      .join(' ');

    return `${arriba} ${abajo}`;
  });

  /** `viewBox` del SVG. */
  protected readonly viewBox = `0 0 ${ANCHO} ${ALTO}`;

  /** Texto alternativo del gráfico (resumen de los datos). */
  protected readonly resumen = computed(() => {
    const total = this.datos().reduce((suma, dato) => suma + dato.valor, 0);

    return `${this.titulo()}. Total: ${total}. ${this.puntos()
      .map((punto) => `${punto.etiqueta}: ${punto.valorTexto}`)
      .join('. ')}`;
  });
}
