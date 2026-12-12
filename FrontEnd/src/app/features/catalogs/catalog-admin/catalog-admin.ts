import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { ApiHttpError } from '../../../core/http/api-error';
import { Categoria, Estado, Prioridad } from '../../../shared/models/catalogo';
import { Button } from '../../../shared/ui/button/button';
import { EmptyState } from '../../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LoadingState } from '../../../shared/ui/loading-state/loading-state';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { CatalogService } from './catalog.service';
import { CategoriaDialog, CategoriaDialogData } from './categoria-dialog';
import { EstadoDialog, EstadoDialogData } from './estado-dialog';
import { PrioridadDialog, PrioridadDialogData } from './prioridad-dialog';

/**
 * Administración de los **catálogos** de SIGET (HU-008, E3-T1).
 *
 * Tres secciones (Categorías, Prioridades y Estados) con su propio estado de
 * carga, vacío y error. Cada catálogo se puede **crear**, **editar** y
 * **desactivar**: no se borra nunca, porque los tickets históricos guardan su
 * categoría, su prioridad y su estado, y borrarlos rompería el histórico.
 *
 * El catálogo vive **siempre en el servidor**: tras cada operación se vuelve
 * a pedir el listado completo, de modo que la categoría creada aparece en el
 * formulario de registro de tickets (CP-018).
 */
@Component({
  selector: 'app-catalog-admin',
  imports: [
    MatDialogModule,
    MatSnackBarModule,
    MatTableModule,
    MatTabsModule,
    PageHeader,
    Button,
    LoadingState,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './catalog-admin.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogAdmin implements OnInit {
  private readonly catalogos = inject(CatalogService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  /** Catálogo de categorías. */
  protected readonly categorias = signal<Categoria[]>([]);
  /** `true` mientras se cargan las categorías. */
  protected readonly categoriasCargando = signal(true);
  /** Error de la última carga de categorías. */
  protected readonly categoriasError = signal<string | null>(null);

  /** Catálogo de prioridades. */
  protected readonly prioridades = signal<Prioridad[]>([]);
  /** `true` mientras se cargan las prioridades. */
  protected readonly prioridadesCargando = signal(true);
  /** Error de la última carga de prioridades. */
  protected readonly prioridadesError = signal<string | null>(null);

  /** Catálogo de estados. */
  protected readonly estados = signal<Estado[]>([]);
  /** `true` mientras se cargan los estados. */
  protected readonly estadosCargando = signal(true);
  /** Error de la última carga de estados. */
  protected readonly estadosError = signal<string | null>(null);

  /** Error de una operación que no ocurre dentro de un diálogo. */
  protected readonly errorOperacion = signal<string | null>(null);

  /** Columnas de la tabla de categorías. */
  protected readonly columnasCategoria = ['nombre', 'descripcion', 'activo', 'acciones'];

  /** Columnas de la tabla de prioridades. */
  protected readonly columnasPrioridad = ['nombre', 'slaHoras', 'activo', 'acciones'];

  /** Columnas de la tabla de estados. */
  protected readonly columnasEstado = ['nombre', 'orden', 'esFinal', 'activo', 'acciones'];

  ngOnInit(): void {
    this.cargarCategorias();
    this.cargarPrioridades();
    this.cargarEstados();
  }

  /* --- Carga ------------------------------------------------------------ */

  /** Vuelve a pedir el catálogo de categorías al servidor. */
  protected cargarCategorias(): void {
    this.categoriasCargando.set(true);
    this.categoriasError.set(null);

    this.catalogos.listarCategorias().subscribe({
      next: (categorias) => {
        this.categorias.set(categorias);
        this.categoriasCargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.categoriasError.set(err.message);
        this.categoriasCargando.set(false);
      },
    });
  }

  /** Vuelve a pedir el catálogo de prioridades al servidor. */
  protected cargarPrioridades(): void {
    this.prioridadesCargando.set(true);
    this.prioridadesError.set(null);

    this.catalogos.listarPrioridades().subscribe({
      next: (prioridades) => {
        this.prioridades.set(prioridades);
        this.prioridadesCargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.prioridadesError.set(err.message);
        this.prioridadesCargando.set(false);
      },
    });
  }

  /** Vuelve a pedir el catálogo de estados al servidor. */
  protected cargarEstados(): void {
    this.estadosCargando.set(true);
    this.estadosError.set(null);

    this.catalogos.listarEstados().subscribe({
      next: (estados) => {
        this.estados.set(estados);
        this.estadosCargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.estadosError.set(err.message);
        this.estadosCargando.set(false);
      },
    });
  }

  /* --- Diálogos --------------------------------------------------------- */

  /** Abre el diálogo de alta o de edición de una categoría. */
  protected abrirCategoria(categoria?: Categoria): void {
    const datos: CategoriaDialogData = {
      modo: categoria ? 'editar' : 'crear',
      ...(categoria ? { categoria } : {}),
    };

    this.dialog
      .open<CategoriaDialog, CategoriaDialogData, Categoria>(CategoriaDialog, {
        data: datos,
        width: '32rem',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((guardada) => {
        if (!guardada) {
          return;
        }

        this.cargarCategorias();
        this.confirmar(
          `Categoría «${guardada.nombre}» ${datos.modo === 'crear' ? 'creada' : 'actualizada'}.`,
        );
      });
  }

  /** Abre el diálogo de alta o de edición de una prioridad. */
  protected abrirPrioridad(prioridad?: Prioridad): void {
    const datos: PrioridadDialogData = {
      modo: prioridad ? 'editar' : 'crear',
      ...(prioridad ? { prioridad } : {}),
    };

    this.dialog
      .open<PrioridadDialog, PrioridadDialogData, Prioridad>(PrioridadDialog, {
        data: datos,
        width: '32rem',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((guardada) => {
        if (!guardada) {
          return;
        }

        this.cargarPrioridades();
        this.confirmar(
          `Prioridad «${guardada.nombre}» ${datos.modo === 'crear' ? 'creada' : 'actualizada'}.`,
        );
      });
  }

  /** Abre el diálogo de alta o de edición de un estado. */
  protected abrirEstado(estado?: Estado): void {
    const datos: EstadoDialogData = {
      modo: estado ? 'editar' : 'crear',
      ...(estado ? { estado } : {}),
    };

    this.dialog
      .open<EstadoDialog, EstadoDialogData, Estado>(EstadoDialog, {
        data: datos,
        width: '32rem',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((guardado) => {
        if (!guardado) {
          return;
        }

        this.cargarEstados();
        this.confirmar(
          `Estado «${guardado.nombre}» ${datos.modo === 'crear' ? 'creado' : 'actualizado'}.`,
        );
      });
  }

  /* --- Activar / desactivar --------------------------------------------- */

  /** Activa o desactiva una categoría (nunca se borra). */
  protected alternarCategoria(categoria: Categoria): void {
    this.actualizarCategoria(categoria, !categoria.activo);
  }

  /** Activa o desactiva una prioridad (nunca se borra). */
  protected alternarPrioridad(prioridad: Prioridad): void {
    this.actualizarPrioridad(prioridad, !prioridad.activo);
  }

  /** Activa o desactiva un estado (nunca se borra). */
  protected alternarEstado(estado: Estado): void {
    this.actualizarEstado(estado, !estado.activo);
  }

  /** Guarda el nuevo estado de una categoría y recarga el catálogo. */
  private actualizarCategoria(categoria: Categoria, activo: boolean): void {
    this.catalogos
      .actualizarCategoria(categoria.id, {
        nombre: categoria.nombre,
        descripcion: categoria.descripcion,
        activo,
      })
      .subscribe({
        next: () => {
          this.cargarCategorias();
          this.confirmar(`Categoría «${categoria.nombre}» ${activo ? 'activada' : 'desactivada'}.`);
        },
        error: (err: ApiHttpError) => this.errorOperacion.set(err.message),
      });
  }

  /** Guarda el nuevo estado de una prioridad y recarga el catálogo. */
  private actualizarPrioridad(prioridad: Prioridad, activo: boolean): void {
    this.catalogos
      .actualizarPrioridad(prioridad.id, {
        nombre: prioridad.nombre,
        descripcion: prioridad.descripcion,
        slaHoras: prioridad.slaHoras,
        nivel: prioridad.nivel,
        tiempoRespuestaMin: prioridad.tiempoRespuestaMin,
        tiempoResolucionMin: prioridad.tiempoResolucionMin,
        activo,
      })
      .subscribe({
        next: () => {
          this.cargarPrioridades();
          this.confirmar(`Prioridad «${prioridad.nombre}» ${activo ? 'activada' : 'desactivada'}.`);
        },
        error: (err: ApiHttpError) => this.errorOperacion.set(err.message),
      });
  }

  /** Guarda el nuevo estado de un estado del flujo y recarga el catálogo. */
  private actualizarEstado(estado: Estado, activo: boolean): void {
    this.catalogos
      .actualizarEstado(estado.id, {
        nombre: estado.nombre,
        descripcion: estado.descripcion,
        color: estado.color,
        orden: estado.orden,
        activo,
      })
      .subscribe({
        next: () => {
          this.cargarEstados();
          this.confirmar(`Estado «${estado.nombre}» ${activo ? 'activado' : 'desactivado'}.`);
        },
        error: (err: ApiHttpError) => this.errorOperacion.set(err.message),
      });
  }

  /* --- Confirmación ----------------------------------------------------- */

  /** Muestra la confirmación de la operación (Tabla 3 del §5.1.3). */
  private confirmar(mensaje: string): void {
    this.snackBar.open(mensaje, 'Cerrar', { duration: 4000 });
  }
}
