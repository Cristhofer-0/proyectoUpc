/**
 * Formulario de registro de tickets (E2-T3 — HU-002).
 *
 * Sólo el rol **Solicitante** puede registrar tickets (así lo exige el
 * enunciado y así lo comprueba el backend con un 403).
 *
 * ## CP-003 — el botón de envío permanece deshabilitado
 *
 * El formulario es **reactivo** y cada control tiene sus validadores, de
 * modo que `form.invalid` es la fuente de verdad del botón: con los campos
 * vacíos el botón está deshabilitado y **no se llama al backend**. Además,
 * los errores se pintan **junto a cada campo** (no en un aviso genérico):
 *
 * - mientras el campo no se ha tocado, el error queda oculto;
 * - en cuanto el usuario lo toca (o intenta enviar), el error aparece bajo
 *   ese campo;
 * - si el backend responde con un **400**, el mensaje que devuelve por
 *   campo (`ApiHttpError.errors`) se pinta en el campo correspondiente.
 */

import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { ApiHttpError } from '../../../core/http/api-error';
import { Categoria, Prioridad } from '../../../shared/models/catalogo';
import { Button } from '../../../shared/ui/button/button';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LoadingState } from '../../../shared/ui/loading-state/loading-state';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { CatalogosService } from '../services/catalogos.service';
import { TicketService } from '../services/ticket.service';

/**
 * Mensajes de validación por defecto del formulario.
 *
 * Se centralizan para que el wording sea homogéneo y para que el test
 * pueda comprobarlos sin depender del texto interno de Angular.
 */
const MENSAJES = {
  titulo: 'Escribe un título de al menos 5 caracteres.',
  descripcion: 'Describe la incidencia con al menos 10 caracteres.',
  categoria: 'Selecciona una categoría.',
  prioridad: 'Selecciona una prioridad.',
} as const;

@Component({
  selector: 'app-ticket-form',
  imports: [
    Button,
    ErrorState,
    LoadingState,
    MatFormField,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    PageHeader,
    ReactiveFormsModule,
  ],
  templateUrl: './ticket-form.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ticketService = inject(TicketService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  /** Categorías del catálogo (sólo las activas). */
  protected readonly categorias = signal<Categoria[]>([]);

  /** Prioridades del catálogo (sólo las activas). */
  protected readonly prioridades = signal<Prioridad[]>([]);

  /** `true` mientras se cargan los catálogos. */
  protected readonly cargando = signal(true);

  /** Mensaje del error al cargar los catálogos. */
  protected readonly errorCatalogo = signal<string | null>(null);

  /** `true` mientras se envía el ticket. */
  protected readonly enviando = signal(false);

  /** Mensaje del error del envío (no atribuible a un campo concreto). */
  protected readonly errorEnvio = signal<string | null>(null);

  /**
   * `true` cuando hay que mostrar los errores de validación.
   *
   * Se activa al intentar enviar el formulario; a partir de ahí los errores
   * de cada campo quedan visibles aunque el campo todavía no se haya tocado.
   */
  protected readonly mostrarErrores = signal(false);

  /**
   * Formulario de alta del ticket.
   *
   * Los nombres de los controles coinciden con los campos del cuerpo que
   * espera `POST /api/tickets` y con las claves de los errores por campo del
   * backend, de modo que el mensaje del 400 se pinte en su sitio.
   */
  protected readonly form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(5)]],
    descripcion: ['', [Validators.required, Validators.minLength(10)]],
    categoriaId: ['', Validators.required],
    prioridadId: ['', Validators.required],
  });

  /** Estado reactivo del formulario para habilitar/deshabilitar el botón de envío. */
  private readonly estadoFormulario = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });

  /** `true` si el formulario tiene errores: el botón queda deshabilitado. */
  protected readonly invalido = computed(() => this.estadoFormulario() !== 'VALID');

  ngOnInit(): void {
    this.cargarCatalogos();
  }

  /* --------------------------------------------------------------------- */
  /* Validación                                                              */
  /* --------------------------------------------------------------------- */

  /**
   * Mensaje de error de un campo, o `null` si el campo es válido.
   *
   * Prioriza el error del servidor (400) sobre el del cliente, porque el
   * backend es la autoridad.
   */
  protected errorCampo(campo: 'titulo' | 'descripcion' | 'categoriaId' | 'prioridadId'): string | null {
    const control = this.form.controls[campo];

    const delServidor = control.getError('servidor');
    if (typeof delServidor === 'string') {
      return delServidor;
    }

    if (!control.touched && !this.mostrarErrores()) {
      return null;
    }

    if (control.hasError('required')) {
      return campo === 'titulo'
        ? MENSAJES.titulo
        : campo === 'descripcion'
          ? MENSAJES.descripcion
          : campo === 'categoriaId'
            ? MENSAJES.categoria
            : MENSAJES.prioridad;
    }

    if (control.hasError('minlength')) {
      return campo === 'titulo' ? MENSAJES.titulo : MENSAJES.descripcion;
    }

    return null;
  }

  /** `true` si el campo debe marcarse como inválido (estilo y accesibilidad). */
  protected esInvalido(campo: 'titulo' | 'descripcion' | 'categoriaId' | 'prioridadId'): boolean {
    const control = this.form.controls[campo];

    return control.invalid && (control.touched || this.mostrarErrores());
  }

  /* --------------------------------------------------------------------- */
  /* Acciones                                                               */
  /* --------------------------------------------------------------------- */

  /**
   * Envía el ticket al backend.
   *
   * Si el formulario es inválido no se llama al servidor: se marcan todos
   * los controles como tocados para que el usuario vea el error de cada
   * campo (CP-003).
   */
  protected enviar(): void {
    this.mostrarErrores.set(true);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.errorEnvio.set(null);

    this.ticketService.crear(this.form.getRawValue()).subscribe({
      next: (creado) => {
        this.snackBar.open(`Ticket ${creado.codigo} registrado correctamente.`, 'Cerrar', {
          duration: 5000,
        });
        void this.router.navigate(['/tickets', creado.id]);
      },
      error: (err: ApiHttpError) => {
        this.enviando.set(false);
        this.errorEnvio.set(err.message);
        this.pintarErroresDelServidor(err.errors);
      },
    });
  }

  /** Vuelve al listado de tickets. */
  protected cancelar(): void {
    void this.router.navigate(['/tickets/mios']);
  }

  /* --------------------------------------------------------------------- */
  /* Consultas                                                               */
  /* --------------------------------------------------------------------- */

  /** Carga los catálogos de categorías y prioridades. */
  private cargarCatalogos(): void {
    this.catalogosService.categorias().subscribe({
      next: (categorias) => {
        this.categorias.set(categorias.filter((categoria) => categoria.activo !== false));
        this.cargarPrioridades();
      },
      error: (err: ApiHttpError) => {
        this.errorCatalogo.set(err.message);
        this.cargando.set(false);
      },
    });
  }

  /** Carga el catálogo de prioridades. */
  private cargarPrioridades(): void {
    this.catalogosService.prioridades().subscribe({
      next: (prioridades) => {
        this.prioridades.set(prioridades.filter((prioridad) => prioridad.activo !== false));
        this.cargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.errorCatalogo.set(err.message);
        this.cargando.set(false);
      },
    });
  }

  /**
   * Pinta en cada campo los errores que devuelve el backend (400).
   *
   * Los errores del servidor se guardan en el control con la clave
   * `servidor`, que tiene prioridad sobre los mensajes del cliente.
   */
  private pintarErroresDelServidor(errores: Record<string, string>): void {
    const campos = ['titulo', 'descripcion', 'categoriaId', 'prioridadId'] as const;

    for (const campo of campos) {
      const mensaje = errores[campo];

      if (mensaje) {
        this.form.controls[campo].setErrors({ servidor: mensaje });
        this.form.controls[campo].markAsTouched();
      }
    }
  }
}
