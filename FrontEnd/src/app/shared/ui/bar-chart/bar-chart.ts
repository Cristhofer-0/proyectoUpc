import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SerieGrafico, colorDe, formatearNumero, recortar } from '../charts/chart-series';

/** Orientación del gráfico de barras. */
export type OrientacionBarra = 'vertical' | 'horizontal';

/** Geometría de una barra ya calculada (en unidades del `viewBox`). */
interface Barra {
  /** Etiqueta completa de la categoría. */
  etiqueta: string;
  /** Etiqueta recortada para que quepa en el eje. */
  etiquetaCorta: string;
  /** Valor de la categoría. */
  valor: number;
  /** Valor formateado para mostrarlo junto a la barra. */
  valorTexto: string;
  /** Color de la barra. */
  color: string;
  /** Coordenadas del rectángulo de la barra. */
  x: number;
  y: number;
  ancho: number;
  alto: number;
  /** Ancla de la etiqueta de categoría. */
  xEtiqueta: number;
  yEtiqueta: number;
  /** Ancla del valor de la barra. */
  xValor: number;
  yValor: number;
}

/** Marca de la escala de valores (línea de la rejilla). */
interface MarcaEje {
  /** Valor de la marca. */
  valor: number;
  /** Texto de la marca. */
  texto: string;
  /** Coordenada vertical de la línea (orientación vertical). */
  y: number;
}

/** Ancho del lienzo del gráfico (coordenadas del `viewBox`). */
const ANCHO = 640;
/** Alto del lienzo en orientación vertical. */
const ALTO_VERTICAL = 300;
/** Alto de una fila en orientación horizontal. */
const ALTO_FILA = 34;
/** Margen izquierdo (eje de valores) en orientación vertical. */
const MARGEN_IZQUIERDO = 48;
/** Margen derecho. */
const MARGEN_DERECHO = 16;
/** Margen superior. */
const MARGEN_SUPERIOR = 24;
/** Margen inferior (etiquetas de categoría). */
const MARGEN_INFERIOR = 56;
/** Ancho reservado a las etiquetas en orientación horizontal. */
const ANCHO_ETIQUETAS = 150;
/** Espacio reservado al final para el valor (orientación horizontal). */
const ESPACIO_VALOR = 70;
/** Longitud máxima de una etiqueta de categoría. */
const LARGO_ETIQUETA = 16;

/**
 * Gráfico de barras en **SVG nativo** (HU-009, E4-T2).
 *
 * Sirve para los dos gráficos de barras del tablero:
 *
 * - **vertical**: tickets por estado.
 * - **horizontal**: tickets por técnico.
 *
 * ## Accesibilidad
 *
 * El SVG es decorativo (`aria-hidden="true"`): los datos se exponen en una
 * tabla oculta con estilos `sr-only`, de modo que un lector de pantalla
 * anuncia cada categoría con su valor. Cada barra lleva además un `<title>`
 * para el tooltip del navegador.
 *
 * ## Sin librerías
 *
 * No depende de `ng2-charts` ni de `chart.js`: el SVG se calcula en TypeScript
 * y se pinta con atributos SVG. Si más adelante se instalan esas librerías,
 * este componente es el punto de sustitución natural (misma API de entrada:
 * una lista de {@link SerieGrafico}).
 */
@Component({
  selector: 'app-bar-chart',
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

  /** Valor máximo de la escala (nunca menor que 1). */
  protected readonly maximo = computed(() => {
    const valores = this.datos().map((dato) => dato.valor);

    return Math.max(1, ...valores);
  });

  /** Marcas de la rejilla (0, 25 %, 50 %, 75 % y 100 % del máximo). */
  protected readonly marcas = computed<MarcaEje[]>(() => {
    if (this.orientacion() === 'horizontal') {
      return [];
    }

    const maximo = this.maximo();
    const alturaGrafico = ALTO_VERTICAL - MARGEN_SUPERIOR - MARGEN_INFERIOR;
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

  /** Barras ya posicionadas dentro del lienzo. */
  protected readonly barras = computed<Barra[]>(() => {
    const datos = this.datos();

    if (datos.length === 0) {
      return [];
    }

    return this.orientacion() === 'vertical' ? this.verticales(datos) : this.horizontales(datos);
  });

  /** Alto del lienzo: en horizontal depende del número de categorías. */
  protected readonly altoLienzo = computed(() =>
    this.orientacion() === 'vertical'
      ? ALTO_VERTICAL
      : MARGEN_SUPERIOR + this.datos().length * ALTO_FILA + 16,
  );

  /** `viewBox` del SVG. */
  protected readonly viewBox = computed(() => `0 0 ${ANCHO} ${this.altoLienzo()}`);

  /** Texto alternativo del gráfico (resumen de los datos). */
  protected readonly resumen = computed(() => {
    const total = this.datos().reduce((suma, dato) => suma + dato.valor, 0);

    return `${this.titulo()}. Total: ${total}. ${this.datos()
      .map((dato) => `${dato.etiqueta}: ${formatearNumero(dato.valor, this.decimales())}`)
      .join('. ')}`;
  });

  /** Barras en orientación vertical (eje de categorías abajo). */
  private verticales(datos: SerieGrafico[]): Barra[] {
    const anchoGrafico = ANCHO - MARGEN_IZQUIERDO - MARGEN_DERECHO;
    const altoGrafico = ALTO_VERTICAL - MARGEN_SUPERIOR - MARGEN_INFERIOR;
    const base = MARGEN_SUPERIOR + altoGrafico;
    const maximo = this.maximo();
    const anchoBanda = anchoGrafico / datos.length;
    const anchoBarra = Math.min(anchoBanda * 0.6, 56);

    return datos.map((dato, indice) => {
      const alto = (dato.valor / maximo) * altoGrafico;
      const x = MARGEN_IZQUIERDO + indice * anchoBanda + (anchoBanda - anchoBarra) / 2;
      const y = base - alto;

      return {
        etiqueta: dato.etiqueta,
        etiquetaCorta: recortar(dato.etiqueta, LARGO_ETIQUETA),
        valor: dato.valor,
        valorTexto: `${formatearNumero(dato.valor, this.decimales())}${this.sufijo()}`,
        color: colorDe(dato, indice),
        x,
        y,
        ancho: anchoBarra,
        alto,
        xEtiqueta: x + anchoBarra / 2,
        yEtiqueta: base + 18,
        xValor: x + anchoBarra / 2,
        yValor: y - 6,
      };
    });
  }

  /** Barras en orientación horizontal (etiquetas a la izquierda). */
  private horizontales(datos: SerieGrafico[]): Barra[] {
    const maximo = this.maximo();
    const anchoMaximo = ANCHO - ANCHO_ETIQUETAS - ESPACIO_VALOR;

    return datos.map((dato, indice) => {
      const ancho = (dato.valor / maximo) * anchoMaximo;
      const y = MARGEN_SUPERIOR + indice * ALTO_FILA + 6;

      return {
        etiqueta: dato.etiqueta,
        etiquetaCorta: recortar(dato.etiqueta, LARGO_ETIQUETA),
        valor: dato.valor,
        valorTexto: `${formatearNumero(dato.valor, this.decimales())}${this.sufijo()}`,
        color: colorDe(dato, indice),
        x: ANCHO_ETIQUETAS,
        y,
        ancho,
        alto: 20,
        xEtiqueta: ANCHO_ETIQUETAS - 10,
        yEtiqueta: y + 14,
        xValor: ANCHO_ETIQUETAS + ancho + 8,
        yValor: y + 14,
      };
    });
  }
}
