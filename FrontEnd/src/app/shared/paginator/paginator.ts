import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { Pagina } from '../models/paginacion';

/**
 * Petición de página que emite el paginador.
 *
 * El paginador **no filtra nada**: es un control *dirigido* (controlled
 * component). La pantalla que lo usa escucha el evento, consulta al backend
 * con `page` y `size` y devuelve la página nueva por el input `pagina`.
 */
export interface PaginacionRequest {
  /** Número de página solicitada, empezando en 0. */
  page: number;
  /** Cantidad de registros por página solicitada. */
  size: number;
}

/**
 * Paginador reutilizable de listados (HU-012).
 *
 * Muestra el rango de registros ("Mostrando 1–10 de 47"), permite ir a la
 * página anterior y a la siguiente y cambiar el tamaño de página.
 *
 * La paginación es **de servidor**: el componente no filtra ni recorta la
 * colección; sólo emite la página que el usuario pide. Los totales se
 * obtienen de la página que devuelve el backend, con la forma
 * {@link Pagina} de `shared/models/paginacion.ts`.
 *
 * Uso típico:
 *
 * ```html
 * <app-paginator [pagina]="pagina()" (pageChange)="cambiarPagina($event)" />
 * ```
 */
@Component({
  selector: 'app-paginator',
  templateUrl: './paginator.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Paginator {
  /**
   * Página devuelta por el servidor.
   *
   * Acepta cualquier `Pagina<T>` (tickets, usuarios, catálogos…), porque
   * aquí sólo se usan sus metadatos: `page`, `size`, `total` y `totalPages`.
   */
  readonly pagina = input<Pagina<unknown> | null>(null);

  /** Tamaños de página ofrecidos en el selector. */
  readonly pageSizes = input<number[]>([10, 25, 50, 100]);

  /** Texto que precede al rango ("Mostrando 1–10 de 47"). */
  readonly label = input('Mostrando');

  /** Evento emitido al pedir otra página o al cambiar el tamaño de página. */
  readonly pageChange = output<PaginacionRequest>();

  /** Número total de registros que cumplen los filtros aplicados. */
  protected readonly total = computed(() => this.pagina()?.total ?? 0);

  /** Número de la página actual, empezando en 0. */
  protected readonly currentPage = computed(() => this.pagina()?.page ?? 0);

  /** Tamaño de página vigente. */
  protected readonly currentSize = computed(() => this.pagina()?.size ?? this.pageSizes()[0] ?? 10);

  /** Número total de páginas disponibles. */
  protected readonly totalPages = computed(() => this.pagina()?.totalPages ?? 0);

  /** Primer registro visible (1 si la página no está vacía). */
  protected readonly first = computed(() =>
    this.total() === 0 ? 0 : this.currentPage() * this.currentSize() + 1,
  );

  /** Último registro visible de la página actual. */
  protected readonly last = computed(() =>
    Math.min((this.currentPage() + 1) * this.currentSize(), this.total()),
  );

  /**
   * Tamaño seleccionado en el desplegable.
   *
   * Es un signal *enlazado* al tamaño vigente: se inicializa con el del
   * backend y se reinicia solo cuando la respuesta llega con otro tamaño.
   * Entre la petición y la respuesta conserva lo que el usuario eligió.
   */
  protected readonly selectedSize = linkedSignal(() => this.currentSize());

  /** Si se puede ir a la página anterior. */
  protected readonly canPrevious = computed(() => this.currentPage() > 0);

  /** Si se puede ir a la página siguiente. */
  protected readonly canNext = computed(() => this.currentPage() + 1 < this.totalPages());

  /** Pide la página anterior. */
  protected previous(): void {
    this.pageChange.emit({ page: this.currentPage() - 1, size: this.currentSize() });
  }

  /** Pide la página siguiente. */
  protected next(): void {
    this.pageChange.emit({ page: this.currentPage() + 1, size: this.currentSize() });
  }

  /**
   * Pide la primera página con el tamaño elegido en el desplegable.
   *
   * Al cambiar el tamaño se vuelve a la primera página: los índices de la
   * página anterior dejarían de tener sentido.
   */
  protected onSizeChange(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);

    if (!Number.isFinite(size) || size <= 0) {
      return;
    }

    this.selectedSize.set(size);
    this.pageChange.emit({ page: 0, size });
  }
}
