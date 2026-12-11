import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Button } from '../button/button';

/**
 * Rango de fechas del tablero (HU-009, E4-T3).
 *
 * Viaja en **todas** las peticiones del tablero: los indicadores
 * (`GET /api/reportes/indicadores`) y la evolución mensual
 * (`GET /api/tickets`).
 */
export interface RangoFechas {
  /** Fecha inicial del rango, inclusive (`YYYY-MM-DD`). */
  desde?: string;
  /** Fecha final del rango, inclusive (`YYYY-MM-DD`). */
  hasta?: string;
}

/**
 * Filtro de rango de fechas **reutilizable** (HU-009, E4-T3).
 *
 * Dos campos de fecha (`desde` y `hasta`) y un botón **Aplicar**. El
 * componente **no consulta nada**: sólo emite el rango cuando el usuario
 * confirma, de modo que la pantalla decide qué peticiones se disparan.
 *
 * ```html
 * <app-date-range-filter
 *   [desde]="rango().desde"
 *   [hasta]="rango().hasta"
 *   (aplicado)="cargar($event)"
 * />
 * ```
 */
@Component({
  selector: 'app-date-range-filter',
  imports: [MatFormFieldModule, MatInputModule, Button],
  templateUrl: './date-range-filter.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateRangeFilter {
  /** Fecha inicial vigente (`YYYY-MM-DD`). */
  readonly desde = input<string>();

  /** Fecha final vigente (`YYYY-MM-DD`). */
  readonly hasta = input<string>();

  /** Emite el rango confirmado por el usuario. */
  readonly aplicado = output<RangoFechas>();

  /** Fecha inicial que se está editando. */
  protected readonly desdeLocal = linkedSignal(() => this.desde() ?? '');

  /** Fecha final que se está editando. */
  protected readonly hastaLocal = linkedSignal(() => this.hasta() ?? '');

  /** Mensaje de validación del rango (vacío si el rango es correcto). */
  protected readonly error = computed(() => {
    const desde = this.desdeLocal();
    const hasta = this.hastaLocal();

    if (desde && hasta && desde > hasta) {
      return 'La fecha inicial no puede ser posterior a la fecha final.';
    }

    return '';
  });

  /** Si el botón de aplicar está disponible. */
  protected readonly valido = computed(() => this.error() === '');

  /** Actualiza la fecha inicial mientras se escribe. */
  protected onDesde(event: Event): void {
    this.desdeLocal.set((event.target as HTMLInputElement).value);
  }

  /** Actualiza la fecha final mientras se escribe. */
  protected onHasta(event: Event): void {
    this.hastaLocal.set((event.target as HTMLInputElement).value);
  }

  /** Atajos de rango rápido para el tablero. */
  protected aplicarAtajo(atajo: 'hoy' | '7d' | '30d' | 'mes' | 'todo'): void {
    if (atajo === 'todo') {
      this.desdeLocal.set('');
      this.hastaLocal.set('');
      this.aplicado.emit({});
      return;
    }

    const hoy = new Date();
    const hasta = this.aIsoLocal(hoy);
    let inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

    if (atajo === '7d') {
      inicio.setDate(inicio.getDate() - 6);
    } else if (atajo === '30d') {
      inicio.setDate(inicio.getDate() - 29);
    } else if (atajo === 'mes') {
      inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    }

    const desde = this.aIsoLocal(inicio);
    this.desdeLocal.set(desde);
    this.hastaLocal.set(hasta);
    this.aplicado.emit({ desde, hasta });
  }

  /** Emite el rango confirmado; los campos vacíos se omiten. */
  protected aplicar(): void {
    if (!this.valido()) {
      return;
    }

    const desde = this.desdeLocal();
    const hasta = this.hastaLocal();

    this.aplicado.emit({
      ...(desde ? { desde } : {}),
      ...(hasta ? { hasta } : {}),
    });
  }

  private aIsoLocal(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }
}
