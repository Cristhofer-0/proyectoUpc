import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ApiHttpError } from '../../../core/http/api-error';
import { Prioridad } from '../../../shared/models/catalogo';
import { CatalogService, PrioridadDatos } from './catalog.service';

/**
 * Datos que recibe el diálogo de prioridades.
 *
 * `modo` decide si el formulario es de alta o de edición; `prioridad` sólo
 * está presente en modo edición.
 */
export interface PrioridadDialogData {
  /** Modo del formulario. */
  modo: 'crear' | 'editar';
  /** Prioridad a editar (`undefined` en el alta). */
  prioridad?: Prioridad;
}

/**
 * Diálogo de **alta y edición** de una prioridad (HU-008).
 *
 * Además del nombre, la prioridad lleva su **SLA en horas** (`slaHoras`),
 * que es el plazo que el backend usa para el vencimiento y para el
 * indicador de cumplimiento del SLA del tablero (CP-010).
 */
@Component({
  selector: 'app-prioridad-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './prioridad-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrioridadDialog {
  private readonly fb = inject(FormBuilder);
  private readonly catalogos = inject(CatalogService);

  /** Referencia al diálogo, para cerrarlo desde la plantilla. */
  protected readonly ref = inject<MatDialogRef<PrioridadDialog, Prioridad | null>>(MatDialogRef);

  /** Datos con los que se abre el diálogo. */
  protected readonly datos = inject<PrioridadDialogData>(MAT_DIALOG_DATA);

  /** `true` mientras se guarda. */
  protected readonly guardando = signal(false);

  /** Errores por campo que devuelve el backend. */
  protected readonly errores = signal<Record<string, string>>({});

  /** Error general (sin errores por campo). */
  protected readonly errorGeneral = signal<string | null>(null);

  /** Formulario del diálogo. */
  protected readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    descripcion: ['', [Validators.maxLength(200)]],
    slaHoras: [24, [Validators.required, Validators.min(1)]],
    activo: [true],
  });

  constructor() {
    const prioridad = this.datos.prioridad;

    if (prioridad) {
      this.formulario.setValue({
        nombre: prioridad.nombre,
        descripcion: prioridad.descripcion ?? '',
        slaHoras: prioridad.slaHoras,
        activo: prioridad.activo,
      });
    }
  }

  /** Quita el error de un campo cuando el usuario vuelve a escribir en él. */
  protected limpiarError(campo: string): void {
    if (!this.errores()[campo]) {
      return;
    }

    const mapa = { ...this.errores() };
    delete mapa[campo];
    this.errores.set(mapa);
    this.formulario.get(campo)?.updateValueAndValidity();
  }

  /** Guarda la prioridad (alta o edición) y cierra el diálogo. */
  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.errores.set({});
    this.errorGeneral.set(null);

    const valor = this.formulario.getRawValue();
    const datos: PrioridadDatos = {
      nombre: valor.nombre.trim(),
      descripcion: valor.descripcion.trim() || undefined,
      slaHoras: Number(valor.slaHoras),
      activo: valor.activo,
    };

    const existente = this.datos.prioridad;
    const peticion =
      this.datos.modo === 'crear' || !existente
        ? this.catalogos.crearPrioridad(datos)
        : this.catalogos.actualizarPrioridad(existente.id, datos);

    peticion.subscribe({
      next: (prioridad) => this.ref.close(prioridad),
      error: (err: ApiHttpError) => {
        this.guardando.set(false);
        this.pintarError(err);
      },
    });
  }

  /**
   * Traduce el error del backend a los mensajes que se pintan.
   *
   * Mismo criterio que en el resto de diálogos: los errores por campo van a
   * su campo, el **409** (nombre duplicado) se muestra junto al `nombre` y
   * el resto se muestra como mensaje general.
   */
  private pintarError(err: ApiHttpError): void {
    const campos = Object.entries(err.errors);

    if (campos.length > 0) {
      const mapa: Record<string, string> = {};

      for (const [campo, mensaje] of campos) {
        mapa[campo] = mensaje;
        this.formulario.get(campo)?.setErrors({ backend: true });
        this.formulario.get(campo)?.markAsTouched();
      }

      this.errores.set(mapa);
      return;
    }

    if (err.status === 409) {
      this.errores.set({ nombre: err.message });
      this.formulario.get('nombre')?.setErrors({ backend: true });
      this.formulario.get('nombre')?.markAsTouched();
      return;
    }

    this.errorGeneral.set(err.message);
  }
}
