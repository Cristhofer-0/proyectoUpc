/**
 * Utilidades de fecha de la feature de tickets.
 *
 * El backend espera las fechas del filtro por rango en formato
 * `YYYY-MM-DD` (ISO-8601 sin hora) y las devuelve en ISO-8601 completo
 * (`2026-03-05T14:32:10.000Z`).
 *
 * **Zona horaria:** las conversiones son **locales** a propósito. El filtro
 * "desde 5 de marzo" debe significar el 5 de marzo del usuario, no el del
 * servidor: por eso no se usa `toISOString()` (que convierte a UTC y
 * desplazaría el día).
 */

/**
 * Convierte una fecha en la cadena `YYYY-MM-DD` de la zona local.
 *
 * @param valor Fecha a convertir.
 */
export function aIsoFecha(valor: Date): string {
  const anio = valor.getFullYear();
  const mes = `${valor.getMonth() + 1}`.padStart(2, '0');
  const dia = `${valor.getDate()}`.padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

/**
 * Convierte una cadena `YYYY-MM-DD` en una fecha local a medianoche.
 *
 * @param valor Fecha en formato `YYYY-MM-DD`.
 * @returns La fecha local, o `null` si la cadena no es válida.
 */
export function desdeIsoFecha(valor: string): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);

  if (!partes) {
    return null;
  }

  const anio = Number(partes[1]);
  const mes = Number(partes[2]) - 1;
  const dia = Number(partes[3]);
  const fecha = new Date(anio, mes, dia);

  return Number.isNaN(fecha.getTime()) ? null : fecha;
}
