/**
 * Bitácora del ticket (E2-T6 — HU-007).
 *
 * Es la **línea de tiempo auditable** del ticket: cada intervención
 * (asignación, cambio de estado, comentario o reapertura) con su autor, su
 * fecha, su hora y, de forma opcional, una imagen de evidencia del avance.
 *
 * ## CP-017 — orden cronológico
 *
 * El backend devuelve las entradas ordenadas, pero la interfaz **vuelve a
 * ordenarlas** antes de pintarlas: así la cronología está garantizada aunque
 * el servidor cambie el orden de las entradas o se añada una nueva con una
 * fecha anterior.
 *
 * ## PM-05 — los avances aparecen y el historial previo no se altera
 *
 * Al registrar un comentario, la nueva entrada se **añade** al historial (no
 * se sustituye) y la lista se vuelve a ordenar.
 */

import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/auth/auth-service';
import { ApiHttpError } from '../../../core/http/api-error';
import {
  Bitacora as EntradaBitacora,
  ImagenBitacora,
  TipoBitacora,
} from '../../../shared/models/bitacora';
import { Button } from '../../../shared/ui/button/button';
import { EmptyState } from '../../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LoadingState } from '../../../shared/ui/loading-state/loading-state';
import { BitacoraService } from '../services/bitacora.service';

/** Etiqueta legible de cada tipo de intervención. */
const ETIQUETAS_TIPO: Record<TipoBitacora, string> = {
  ASIGNACION: 'Asignación',
  CAMBIO_ESTADO: 'Cambio de estado',
  COMENTARIO: 'Comentario',
  REAPERTURA: 'Reapertura',
};

/** Tamaño máximo permitido para la imagen de evidencia (5 MB). */
const MAX_TAMANO_IMAGEN = 5 * 1024 * 1024;

/** Formatos de imagen aceptados. */
const TIPOS_IMAGEN_PERMITIDOS = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

/** Imagen seleccionada en el formulario antes de enviarla. */
interface ImagenAdjunta extends ImagenBitacora {
  tamano: number;
  archivo?: File;
}

@Component({
  selector: 'app-bitacora',
  imports: [
    Button,
    DatePipe,
    EmptyState,
    ErrorState,
    LoadingState,
    MatFormField,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
  ],
  templateUrl: './bitacora.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Bitacora {
  private readonly bitacoraService = inject(BitacoraService);
  private readonly authService = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);

  /** Identificador del ticket cuya bitácora se muestra. */
  readonly ticketId = input.required<string>();

  /**
   * Contador de refresco.
   *
   * El detalle del ticket lo incrementa cuando una acción añade una entrada
   * al historial (asignación, cambio de estado o reapertura); el panel vuelve
   * a consultar la bitácora y la línea de tiempo se actualiza.
   */
  readonly refresco = input(0);

  /** Evento emitido cuando se registra una intervención nueva. */
  readonly registrado = output<EntradaBitacora>();

  /** Entradas de la bitácora, tal y como las devuelve el servidor. */
  protected readonly entradas = signal<EntradaBitacora[]>([]);

  /** `true` mientras se carga la bitácora. */
  protected readonly cargando = signal(true);

  /** Mensaje del error de la última consulta. */
  protected readonly error = signal<string | null>(null);

  /** `true` mientras se registra un comentario. */
  protected readonly registrando = signal(false);

  /** Mensaje del error al registrar el comentario. */
  protected readonly errorRegistro = signal<string | null>(null);

  /** Texto actual del comentario para el contador de caracteres. */
  protected readonly comentarioTexto = signal('');

  /** Imagen opcional seleccionada para acompañar el avance. */
  protected readonly imagenAdjunta = signal<ImagenAdjunta | null>(null);

  /** Error de validación del archivo de imagen (tipo o tamaño). */
  protected readonly errorImagen = signal<string | null>(null);

  /** `true` mientras el usuario arrastra un archivo sobre la zona de carga. */
  protected readonly arrastrando = signal(false);

  /** Imagen abierta en el visor ampliado (lightbox), o `null`. */
  protected readonly imagenAmpliada = signal<ImagenBitacora | null>(null);

  /**
   * Entradas en **orden cronológico** (CP-017).
   *
   * La comparación es lexicográfica sobre la cadena ISO-8601, que coincide
   * con el orden temporal porque el formato es de longitud fija.
   */
  protected readonly lineaTiempo = computed<EntradaBitacora[]>(() =>
    [...this.entradas()].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora)),
  );

  /**
   * `true` si el usuario puede registrar comentarios en la bitácora.
   *
   * El solicitante sólo puede consultar los registros (`BITACORA_VER`); no
   * puede registrar comentarios ni avances (`BITACORA_ESCRIBIR`).
   */
  protected readonly puedeRegistrarComentario = computed(
    () =>
      this.authService.hasPermission('BITACORA_ESCRIBIR') ||
      this.authService.hasRole('TECNICO', 'COORDINADOR', 'ADMINISTRADOR'),
  );

  /** Formulario para registrar un avance o comentario. */
  protected readonly form = this.fb.nonNullable.group({
    comentario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(1000)]],
  });

  constructor() {
    effect(() => {
      const ticketId = this.ticketId();
      const _refresco = this.refresco();

      if (ticketId) {
        this.cargar(ticketId);
      }
    });
  }

  /** Etiqueta legible del tipo de intervención. */
  protected etiquetaTipo(tipo: TipoBitacora): string {
    return ETIQUETAS_TIPO[tipo] ?? tipo;
  }

  /** Actualiza el contador de caracteres del comentario. */
  protected onComentarioInput(event: Event): void {
    this.comentarioTexto.set((event.target as HTMLTextAreaElement).value);
  }

  /** Procesa la imagen elegida desde el selector de archivos. */
  protected onImagenSeleccionada(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const archivo = inputEl.files?.[0];
    this.procesarArchivo(archivo);
    inputEl.value = '';
  }

  /** Resalta la zona de carga al arrastrar un archivo encima. */
  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.arrastrando.set(true);
  }

  /** Quita el resaltado al salir de la zona de carga. */
  protected onDragLeave(): void {
    this.arrastrando.set(false);
  }

  /** Procesa la imagen soltada sobre la zona de carga. */
  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.arrastrando.set(false);
    this.procesarArchivo(event.dataTransfer?.files?.[0]);
  }

  /** Valida tipo y tamaño de la imagen y genera su vista previa. */
  protected procesarArchivo(archivo: File | undefined): void {
    if (!archivo) {
      return;
    }

    if (!TIPOS_IMAGEN_PERMITIDOS.has(archivo.type)) {
      this.errorImagen.set('Solo se permiten imágenes PNG, JPG, WEBP o GIF.');
      return;
    }

    if (archivo.size > MAX_TAMANO_IMAGEN) {
      this.errorImagen.set('La imagen no debe superar los 5 MB.');
      return;
    }

    this.errorImagen.set(null);

    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === 'string') {
        this.imagenAdjunta.set({
          url: lector.result,
          nombre: archivo.name,
          tamano: archivo.size,
          archivo,
        });
      }
    };
    lector.readAsDataURL(archivo);
  }

  /** Quita la imagen adjunta antes de enviar el avance. */
  protected quitarImagen(): void {
    this.imagenAdjunta.set(null);
    this.errorImagen.set(null);
  }

  /** Formatea el peso del archivo en KB o MB. */
  protected formatearTamano(bytes: number): string {
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
    }
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  /** Abre la imagen en el visor ampliado. */
  protected abrirImagen(imagen: ImagenBitacora): void {
    this.imagenAmpliada.set(imagen);
  }

  /** Cierra el visor ampliado. */
  protected cerrarImagen(): void {
    this.imagenAmpliada.set(null);
  }

  /**
   * Registra un comentario (y su imagen opcional) en la bitácora (HU-007).
   *
   * La entrada nueva se **añade** al historial: las anteriores no se tocan
   * (PM-05).
   */
  protected registrar(): void {
    if (!this.puedeRegistrarComentario()) {
      return;
    }

    const comentario = this.form.controls.comentario.value.trim();

    if (!comentario) {
      this.form.controls.comentario.markAsTouched();
      return;
    }

    this.registrando.set(true);
    this.errorRegistro.set(null);

    const adjunta = this.imagenAdjunta();
    const payload = {
      comentario,
      tipo: 'COMENTARIO' as const,
      ...(adjunta
        ? {
            imagen: { url: adjunta.url, nombre: adjunta.nombre },
            ...(adjunta.archivo ? { archivo: adjunta.archivo } : {}),
          }
        : {}),
    };

    this.bitacoraService.registrar(this.ticketId(), payload).subscribe({
      next: (entrada) => {
        this.registrando.set(false);
        this.entradas.update((entradas) => [...entradas, entrada]);
        this.form.reset();
        this.comentarioTexto.set('');
        this.quitarImagen();
        this.snackBar.open('Comentario registrado en la bitácora.', 'Cerrar', { duration: 4000 });
        this.registrado.emit(entrada);
      },
      error: (err: ApiHttpError) => {
        this.registrando.set(false);
        this.errorRegistro.set(err.message);
      },
    });
  }

  /**
   * Vuelve a consultar la bitácora del ticket.
   *
   * Es **pública** porque el detalle del ticket la llama tras una
   * asignación, un cambio de estado o una reapertura: todas ellas añaden
   * una entrada nueva al historial.
   */
  recargar(): void {
    this.cargar(this.ticketId());
  }

  /** Consulta la bitácora del ticket. */
  private cargar(ticketId: string): void {
    this.cargando.set(true);
    this.error.set(null);

    this.bitacoraService.listar(ticketId).subscribe({
      next: (entradas) => {
        this.entradas.set(entradas);
        this.cargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.error.set(err.message);
        this.cargando.set(false);
      },
    });
  }
}
