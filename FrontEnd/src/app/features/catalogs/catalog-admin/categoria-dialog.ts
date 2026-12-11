import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ApiHttpError } from '../../../core/http/api-error';
import { Categoria } from '../../../shared/models/catalogo';
import { CatalogService, CategoriaDatos } from './catalog.service';

/**
 * Datos que recibe el diálogo de categorías.
 *
 * `modo` decide si el formulario es de alta o de edición; `categoria` sólo
 * está presente en modo edición.
 */
export interface CategoriaDialogData {
  /** Modo del formulario. */
  modo: 'crear' | 'editar';
  /** Categoría a editar (`undefined` en el alta). */
  categoria?: Categoria;
}

/**
 * Diálogo de **alta y edición** de una categoría (HU-008).
 *
 * El diálogo hace la escritura contra la API y devuelve la categoría
 * guardada. Los errores de validación del backend (`ApiHttpError.errors`)
 * se pintan **junto al campo** correspondiente (Tabla 3 del §5.1.3).
 */
@Component({
  selector: 'app-categoria-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './categoria-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriaDialog {
  private readonly fb = inject(FormBuilder);
  private readonly catalogos = inject(CatalogService);

  /** Referencia al diálogo, para cerrarlo desde la plantilla. */
  protected readonly ref = inject<MatDialogRef<CategoriaDialog, Categoria | null>>(MatDialogRef);

  /** Datos con los que se abre el diálogo. */
  protected readonly datos = inject<CategoriaDialogData>(MAT_DIALOG_DATA);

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
    activo: [true],
  });

  constructor() {
    const categoria = this.datos.categoria;

    if (categoria) {
      this.formulario.setValue({
        nombre: categoria.nombre,
        descripcion: categoria.descripcion ?? '',
        activo: categoria.activo,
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

  /** Guarda la categoría (alta o edición) y cierra el diálogo. */
  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.errores.set({});
    this.errorGeneral.set(null);

    const valor = this.formulario.getRawValue();
    const datos: CategoriaDatos = {
      nombre: valor.nombre.trim(),
      descripcion: valor.descripcion.trim() || undefined,
      activo: valor.activo,
    };

    const existente = this.datos.categoria;
    const peticion =
      this.datos.modo === 'crear' || !existente
        ? this.catalogos.crearCategoria(datos)
        : this.catalogos.actualizarCategoria(existente.id, datos);

    peticion.subscribe({
      next: (categoria) => this.ref.close(categoria),
      error: (err: ApiHttpError) => {
        this.guardando.set(false);
        this.pintarError(err);
      },
    });
  }

  /**
   * Traduce el error del backend a los mensajes que se pintan.
   *
   * - Si vienen errores por campo, cada uno va a su campo.
   * - Un **409** sin errores por campo es, en los catálogos, siempre un
   *   nombre duplicado: se muestra junto al campo `nombre`.
   * - El resto de errores se muestran como mensaje general.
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
