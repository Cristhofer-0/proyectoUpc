import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ApiHttpError } from '../../../core/http/api-error';
import { Estado } from '../../../shared/models/catalogo';
import { CatalogService, EstadoDatos } from './catalog.service';

/**
 * Datos que recibe el diálogo de estados.
 *
 * `modo` decide si el formulario es de alta o de edición; `estado` sólo
 * está presente en modo edición.
 */
export interface EstadoDialogData {
  /** Modo del formulario. */
  modo: 'crear' | 'editar';
  /** Estado a editar (`undefined` en el alta). */
  estado?: Estado;
}

/**
 * Diálogo de **alta y edición** de un estado del flujo (HU-008).
 *
 * Además del nombre, el estado lleva su **orden** (su posición en el flujo) y
 * la marca de **estado final** (sin transiciones de salida, salvo la
 * reapertura).
 */
@Component({
  selector: 'app-estado-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './estado-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadoDialog {
  private readonly fb = inject(FormBuilder);
  private readonly catalogos = inject(CatalogService);

  /** Referencia al diálogo, para cerrarlo desde la plantilla. */
  protected readonly ref = inject<MatDialogRef<EstadoDialog, Estado | null>>(MatDialogRef);

  /** Datos con los que se abre el diálogo. */
  protected readonly datos = inject<EstadoDialogData>(MAT_DIALOG_DATA);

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
    orden: [1, [Validators.required, Validators.min(1)]],
    esFinal: [false],
    activo: [true],
  });

  constructor() {
    const estado = this.datos.estado;

    if (estado) {
      this.formulario.setValue({
        nombre: estado.nombre,
        descripcion: estado.descripcion ?? '',
        orden: estado.orden,
        esFinal: estado.esFinal,
        activo: estado.activo,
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

  /** Guarda el estado (alta o edición) y cierra el diálogo. */
  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.errores.set({});
    this.errorGeneral.set(null);

    const valor = this.formulario.getRawValue();
    const datos: EstadoDatos = {
      nombre: valor.nombre.trim(),
      descripcion: valor.descripcion.trim() || undefined,
      orden: Number(valor.orden),
      esFinal: valor.esFinal,
      activo: valor.activo,
    };

    const existente = this.datos.estado;
    const peticion =
      this.datos.modo === 'crear' || !existente
        ? this.catalogos.crearEstado(datos)
        : this.catalogos.actualizarEstado(existente.id, datos);

    peticion.subscribe({
      next: (estado) => this.ref.close(estado),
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
