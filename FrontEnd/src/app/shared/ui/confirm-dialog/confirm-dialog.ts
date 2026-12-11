import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { Button } from '../button/button';

/** Configuración del diálogo genérico de confirmación. */
export interface ConfirmDialogData {
  /** Título del diálogo. */
  titulo: string;
  /** Explicación clara de la consecuencia de confirmar. */
  mensaje: string;
  /** Etiqueta del botón de confirmación (por defecto, "Confirmar"). */
  confirmarTexto?: string;
  /** Etiqueta del botón de cancelación (por defecto, "Cancelar"). */
  cancelarTexto?: string;
  /** Si es `true`, el botón de confirmación usa el tono destructivo (`danger`). */
  destructivo?: boolean;
}

/**
 * Diálogo reutilizable de confirmación para acciones sensibles o irreversibles
 * (por ejemplo, desactivar un usuario).
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [Button, MatDialogTitle, MatDialogContent, MatDialogActions],
  templateUrl: './confirm-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  private readonly dialogRef = inject<MatDialogRef<ConfirmDialog, boolean>>(MatDialogRef);
  protected readonly datos = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  protected cancelar(): void {
    this.dialogRef.close(false);
  }

  protected confirmar(): void {
    this.dialogRef.close(true);
  }
}
