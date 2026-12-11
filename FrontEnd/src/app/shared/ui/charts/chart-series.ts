/**
 * Tipos y utilidades compartidos por los gráficos del tablero (HU-009).
 *
 * Los tres gráficos (`bar-chart`, `donut-chart` y `line-chart`) se renderizan
 * con **ApexCharts** (`ng-apexcharts`) y conservan la misma API declarativa de
 * entrada (`SerieGrafico[]`), además de exponer los datos en una tabla
 * `sr-only` para lectores de pantalla.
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

/** Tipografía principal usada por los gráficos de ApexCharts. */
export const FUENTE_GRAFICOS = "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

/**
 * Paleta por defecto de los gráficos.
 *
 * Reutiliza los tokens de color del proyecto (`chart-1` … `chart-6`) para que
 * los gráficos casen con el resto de la interfaz. El orden de las series es
 * fijo: no se reordena entre gráficos.
 */
export const PALETA_GRAFICOS: readonly string[] = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
  'var(--color-chart-6)',
];

/**
 * Valores de respaldo para tokens CSS de `styles.css`.
 *
 * En el navegador `resolverColorCss()` lee el valor real de `:root`; este mapa
 * sólo entra en juego en entornos sin hojas de estilo cargadas (como jsdom en
 * pruebas unitarias) para que ApexCharts siempre reciba un color hex válido.
 */
const RESPALDO_TOKENS_CSS: Record<string, string> = {
  '--color-chart-1': '#c5310e',
  '--color-chart-2': '#2563eb',
  '--color-chart-3': '#15803d',
  '--color-chart-4': '#d97706',
  '--color-chart-5': '#6d28d9',
  '--color-chart-6': '#6b635c',
  '--color-primary': '#c5310e',
  '--color-surface': '#ffffff',
  '--color-surface-alt': '#f7f5f3',
  '--color-border': '#e5e0db',
  '--color-text': '#1a1614',
  '--color-text-muted': '#6b635c',
  '--color-status-abierto': '#1d4ed8',
  '--color-status-en-progreso': '#6d28d9',
  '--color-status-en-espera': '#b45309',
  '--color-status-resuelto': '#15803d',
  '--color-status-cerrado': '#6b635c',
  '--color-priority-alta': '#be123c',
  '--color-priority-media': '#b45309',
  '--color-priority-baja': '#2563eb',
  '--color-sla-vencido': '#be123c',
  '--color-sla-riesgo': '#b45309',
  '--color-sla-cumplido': '#15803d',
};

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

/**
 * Resuelve un token CSS (`var(--color-…)`) a su valor computado (hex/rgb) para
 * que ApexCharts pueda calcular degradados, opacidades y estados hover.
 */
export function resolverColorCss(valor: string): string {
  const coincidencia = /^var\(\s*(--[^,\s)]+)/.exec(valor.trim());

  if (!coincidencia) {
    return valor;
  }

  const propiedad = coincidencia[1];

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const calculado = window.getComputedStyle(document.documentElement).getPropertyValue(propiedad).trim();

    if (calculado) {
      return calculado;
    }
  }

  return RESPALDO_TOKENS_CSS[propiedad] ?? '#c5310e';
}

/**
 * Comprueba si el entorno soporta medición SVG (`getBBox`), requerida por
 * ApexCharts para dibujar en el DOM. En navegadores reales es `true`; en jsdom
 * es `false`.
 */
export function soportaApexCharts(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof SVGGraphicsElement !== 'undefined' &&
    typeof SVGGraphicsElement.prototype.getBBox === 'function'
  );
}
