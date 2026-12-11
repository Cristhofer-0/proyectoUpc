/**
 * Tipos y utilidades compartidos por los gráficos del tablero (HU-009).
 *
 * Los tres gráficos (`bar-chart`, `donut-chart` y `line-chart`) se dibujan
 * **en SVG nativo**, sin librerías externas: el proyecto no puede instalar
 * `ng2-charts`/`chart.js` en este momento y el enunciado sólo exige "gráficos
 * y filtros por fecha". Con SVG el bundle no crece, el gráfico escala con
 * Tailwind y es accesible (el SVG es decorativo y los datos se exponen en una
 * tabla oculta para los lectores de pantalla).
 */

/**
 * Un punto de una serie: una categoría con su valor.
 *
 * Es el formato de entrada común de los tres gráficos: el tablero convierte
 * los conteos del backend (`porEstado`, `porPrioridad`, `porTecnico`…) en
 * listas de {@link SerieGrafico} y se las pasa tal cual.
 */
export interface SerieGrafico {
  /** Etiqueta de la categoría (estado, prioridad, técnico o mes). */
  etiqueta: string;
  /** Valor de la categoría. */
  valor: number;
  /**
   * Color del trazo o del relleno.
   *
   * Opcional: si no se indica, el gráfico usa la {@link PALETA_GRAFICOS} por
   * defecto, cycling por el índice de la categoría.
   */
  color?: string;
}

/**
 * Paleta por defecto de los gráficos.
 *
 * Reutiliza los tokens de color del proyecto (azul de marca, ámbar, verde,
 * rojo) para que los gráficos casen con el resto de la interfaz.
 */
export const PALETA_GRAFICOS: readonly string[] = [
  '#1d4ed8',
  '#d97706',
  '#16a34a',
  '#dc2626',
  '#2563eb',
  '#0891b2',
  '#7c3aed',
];

/**
 * Formatea un número con el convenio español (coma decimal).
 *
 * Se usa `toFixed` + `replace` en lugar de `Intl.NumberFormat` para no
 * depender de los datos de idioma del entorno de ejecución: el resultado es
 * idéntico en el navegador, en Node y en las pruebas.
 *
 * @param valor Número a formatear.
 * @param decimales Número de decimales (por defecto, ninguno).
 */
export function formatearNumero(valor: number, decimales = 0): string {
  const texto = valor.toFixed(decimales);

  return decimales > 0 ? texto.replace('.', ',') : texto;
}

/**
 * Recorta un texto largo para que quepa en una etiqueta del gráfico.
 *
 * @param texto Texto original.
 * @param largo Número máximo de caracteres.
 */
export function recortar(texto: string, largo: number): string {
  return texto.length <= largo ? texto : `${texto.slice(0, Math.max(largo - 1, 1))}…`;
}

/**
 * Calcula el color de una categoría: el suyo propio o el de la paleta por
 * defecto, cycling por el índice.
 *
 * @param serie Punto de la serie.
 * @param indice Posición del punto dentro de la serie.
 */
export function colorDe(serie: SerieGrafico, indice: number): string {
  if (serie.color) {
    return serie.color;
  }

  return PALETA_GRAFICOS[indice % PALETA_GRAFICOS.length];
}
