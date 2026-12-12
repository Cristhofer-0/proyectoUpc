/**
 * Listado de tickets (E2-T2 — HU-003 y HU-012).
 *
 * Es la bandeja de trabajo del equipo de soporte técnico: tabla con filtros
 * por estado, prioridad, técnico y rango de fechas, ordenamiento por columna
 * y paginación de servidor.
 *
 * ## Los tres estados obligatorios (CP-016)
 *
 * - **Cargando**: `app-loading-state` mientras el servidor responde.
 * - **Vacío**: `app-empty-state` con la acción "Limpiar filtros".
 * - **Error**: `app-error-state` con la acción "Reintentar", que vuelve a
 *   disparar la consulta.
 *
 * ## `/tickets` y `/tickets/mios`
 *
 * Las dos rutas montan **este mismo componente**; lo que las diferencia es el
 * atributo `data.ambito` de la ruta (`'todos'` o `'mios'`), que el router
 * enlaza a la entrada `ambito` de la pantalla. El backend ya aplica el
 * filtro por rol (un solicitante sólo ve sus propios tickets), de modo que no
 * hace falta enviar ningún parámetro extra: la diferencia es de **contenido**
 * (título, subtítulo y acción "Nuevo ticket") y de **permisos** (el filtro
 * por técnico se oculta al solicitante, que no puede consultar el directorio
 * de usuarios).
 *
 * ## Estado
 *
 * Todo vive en signals del componente (no en la URL): los filtros, la
 * página, el tamaño y el orden se combinan en **una sola** petición al
 * servidor, que es lo que exige CP-014 / PM-07.
 */

import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable,
  MatTableDataSource,
} from '@angular/material/table';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { provideNativeDateAdapter } from '@angular/material/core';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
} from '@angular/material/datepicker';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSort, MatSortHeader } from '@angular/material/sort';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiHttpError } from '../../../core/http/api-error';
import { Paginator, PaginacionRequest } from '../../../shared/paginator/paginator';
import { AuthService } from '../../../core/auth/auth-service';
import { Estado, Prioridad } from '../../../shared/models/catalogo';
import { FiltrosTicket } from '../../../shared/models/filtros';
import { Ordenamiento, Pagina } from '../../../shared/models/paginacion';
import { EstadoTicket, TicketResumen } from '../../../shared/models/ticket';
import { Usuario } from '../../../shared/models/usuario';
import { Button } from '../../../shared/ui/button/button';
import { EmptyState } from '../../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LoadingState } from '../../../shared/ui/loading-state/loading-state';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { PriorityChip } from '../../../shared/ui/priority-chip/priority-chip';
import { StatusChip } from '../../../shared/ui/status-chip/status-chip';
import { CatalogosService } from '../services/catalogos.service';
import { DirectorioService } from '../services/directorio.service';
import { TicketService } from '../services/ticket.service';
import { aIsoFecha } from '../utils/fechas';

/**
 * Ámbito del listado.
 *
 * - `todos`: bandeja general (Técnico, Coordinador y Administrador).
 * - `mios`: vista personal del solicitante.
 */
export type AmbitoListado = 'todos' | 'mios';

/**
 * Evento de ordenamiento que emite `MatSort`.
 *
 * `direction` vale `'asc'`, `'desc'` o `''` (el usuario ha limpiado el
 * ordenamiento).
 */
export interface EventoOrden {
  /** Columna por la que se ordena. */
  active: string;
  /** Sentido del ordenamiento. */
  direction: 'asc' | 'desc' | '';
}

@Component({
  selector: 'app-ticket-list',
  imports: [
    Button,
    DatePipe,
    EmptyState,
    ErrorState,
    LoadingState,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatFormField,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatInput,
    MatLabel,
    MatOption,
    MatRow,
    MatRowDef,
    MatSelect,
    MatSort,
    MatSortHeader,
    MatSuffix,
    MatTable,
    PageHeader,
    Paginator,
    PriorityChip,
    RouterLink,
    StatusChip,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './ticket-list.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketList implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly directorioService = inject(DirectorioService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  /**
   * Ámbito de la vista.
   *
   * Lo enlaza el router desde `data.ambito` de la ruta (`'todos'` en
   * `/tickets`, `'mios'` en `/tickets/mios`).
   */
  readonly ambito = input<AmbitoListado>('todos');

  /* --------------------------------------------------------------------- */
  /* Estado de la consulta                                                  */
  /* --------------------------------------------------------------------- */

  /** Página devuelta por el servidor. */
  protected readonly pagina = signal<Pagina<TicketResumen> | null>(null);

  /** `true` mientras hay una consulta en vuelo. */
  protected readonly cargando = signal(false);

  /** Mensaje del último error de la consulta (o `null`). */
  protected readonly error = signal<string | null>(null);

  /** Tickets de la página actual. */
  protected readonly ticketsListados = computed<TicketResumen[]>(
    () => this.pagina()?.content ?? [],
  );

  /**
   * Fuente de datos de la tabla.
   *
   * La tabla de Material 22 espera un `dataSource` que notifique los cambios
   * mediante un `BehaviorSubject`: enlazar directamente un signal al
   * `[dataSource]` deja el *differ* de columnas sin inicializar y la tabla
   * revienta al renderizar.
   *
   * No lleva paginador ni `sortData` propios porque **ambos son del servidor**:
   * el backend ya devuelve la página y el orden solicitados.
   */
  protected readonly dataSource = new MatTableDataSource<TicketResumen>([]);

  /** Refleja en la tabla los tickets de la página actual. */
  private readonly sincronizaDataSource = effect(() => {
    this.dataSource.data = this.ticketsListados();
  });

  /* --------------------------------------------------------------------- */
  /* Criterios de búsqueda                                                  */
  /* --------------------------------------------------------------------- */

  /** Filtro por estado (cadena vacía = sin restricción). */
  protected readonly estado = signal<EstadoTicket | ''>('');

  /** Filtro por identificador de prioridad (cadena vacía = sin restricción). */
  protected readonly prioridad = signal('');

  /** Filtro por identificador de técnico (cadena vacía = sin restricción). */
  protected readonly tecnico = signal('');

  /** Rango de fechas de creación (inclusivo). */
  protected readonly rango = signal<{ desde: Date | null; hasta: Date | null }>({
    desde: null,
    hasta: null,
  });

  /** Número de página (empezando en 0). */
  protected readonly paginaActual = signal(0);

  /** Cantidad de tickets por página. */
  protected readonly tamano = signal(10);

  /** Criterio de ordenamiento vigente. */
  protected readonly orden = signal<Ordenamiento>({ campo: 'creadoEn', direccion: 'desc' });

  /**
   * Criterios que viajan al servidor.
   *
   * Se **combinan**: filtros + paginación + ordenamiento en una sola
   * petición (CP-014 / PM-07).
   */
  protected readonly filtros = computed<FiltrosTicket>(() => {
    const { desde, hasta } = this.rango();

    return {
      estado: this.estado() || undefined,
      prioridad: this.prioridad() || undefined,
      tecnicoId: this.tecnico() || undefined,
      desde: desde ? aIsoFecha(desde) : undefined,
      hasta: hasta ? aIsoFecha(hasta) : undefined,
      page: this.paginaActual(),
      size: this.tamano(),
      sort: this.orden(),
    };
  });

  /* --------------------------------------------------------------------- */
  /* Catálogos para los filtros                                             */
  /* --------------------------------------------------------------------- */

  /** Catálogo de estados, usado para poblar el filtro de estado. */
  protected readonly catalogoEstados = signal<Estado[]>([]);

  /** Catálogo de prioridades, usado para poblar el filtro de prioridad. */
  protected readonly catalogoPrioridades = signal<Prioridad[]>([]);

  /** Técnicos disponibles para el filtro (sólo en la bandeja general). */
  protected readonly tecnicos = signal<Usuario[]>([]);

  /** Opciones del filtro de estado, ordenadas por su posición en el flujo. */
  protected readonly opcionesEstado = computed<EstadoTicket[]>(() =>
    this.catalogoEstados()
      .filter((estado) => estado.activo !== false)
      .sort((a, b) => a.orden - b.orden)
      .map((estado) => estado.nombre as EstadoTicket),
  );

  /** Opciones del filtro de prioridad. */
  protected readonly opcionesPrioridad = computed<Prioridad[]>(() =>
    this.catalogoPrioridades().filter((prioridad) => prioridad.activo !== false),
  );

  /** Muestra el filtro por técnico sólo en la bandeja general para roles con permiso de asignación/supervisión. */
  protected readonly muestraTecnicos = computed(
    () =>
      this.ambito() === 'todos' &&
      this.authService.hasRole('COORDINADOR', 'ADMINISTRADOR'),
  );

  /* --------------------------------------------------------------------- */
  /* Presentación                                                            */
  /* --------------------------------------------------------------------- */

  /** Columnas de la tabla. */
  protected readonly columnas = [
    'codigo',
    'titulo',
    'estado',
    'prioridad',
    'tecnico',
    'sla',
    'creadoEn',
    'acciones',
  ];

  /** Titular de la pantalla, según el ámbito. */
  protected readonly titulo = computed(() =>
    this.ambito() === 'mios' ? 'Mis tickets' : 'Tickets',
  );

  /** Subtítulo de la pantalla, según el ámbito. */
  protected readonly subtitulo = computed(() =>
    this.ambito() === 'mios'
      ? 'Solicitudes que registraste, con su estado actual.'
      : 'Bandeja de incidencias del equipo de soporte técnico.',
  );

  /** Mensaje del estado vacío, según si hay filtros aplicados. */
  protected readonly mensajeVacio = computed(() =>
    this.hayFiltros()
      ? 'No hay tickets que cumplan los filtros aplicados. Prueba a limpiarlos.'
      : 'Todavía no hay tickets registrados en el sistema.',
  );

  /** Cantidad de filtros activos en este momento. */
  protected readonly filtrosActivos = computed(() => {
    const { desde, hasta } = this.rango();
    return [this.estado(), this.prioridad(), this.tecnico(), desde, hasta].filter(Boolean).length;
  });

  /** `true` si hay algún filtro activo. */
  protected readonly hayFiltros = computed(() => this.filtrosActivos() > 0);

  ngOnInit(): void {
    this.hidratarDesdeUrl();
    this.cargarCatalogos();

    // El directorio de técnicos (`GET /api/usuarios/tecnicos`, RN-USU-08) está
    // restringido a COORDINADOR y ADMINISTRADOR; ni el solicitante ni el
    // técnico deben consultarlo.
    if (this.muestraTecnicos()) {
      this.cargarTecnicos();
    }

    this.cargar();
  }

  /* --------------------------------------------------------------------- */
  /* Acciones                                                               */
  /* --------------------------------------------------------------------- */

  /** Cambia el filtro por estado y vuelve a consultar. */
  protected onEstado(valor: string): void {
    this.estado.set((valor || '') as EstadoTicket | '');
    this.recargar();
  }

  /** Cambia el filtro por prioridad y vuelve a consultar. */
  protected onPrioridad(valor: string): void {
    this.prioridad.set(valor || '');
    this.recargar();
  }

  /** Cambia el filtro por técnico y vuelve a consultar. */
  protected onTecnico(valor: string): void {
    this.tecnico.set(valor || '');
    this.recargar();
  }

  /** Cambia la fecha inicial del rango y vuelve a consultar. */
  protected onDesde(valor: Date | null): void {
    this.rango.update((rango) => ({ ...rango, desde: valor }));
    this.recargar();
  }

  /** Cambia la fecha final del rango y vuelve a consultar. */
  protected onHasta(valor: Date | null): void {
    this.rango.update((rango) => ({ ...rango, hasta: valor }));
    this.recargar();
  }

  /**
   * Aplica el ordenamiento por columna.
   *
   * El orden lo resuelve el servidor (paginación de servidor), así que el
   * evento de `MatSort` dispara una consulta nueva.
   */
  protected onOrden(evento: EventoOrden): void {
    const direccion = evento.direction === 'asc' ? 'asc' : 'desc';

    this.orden.set({ campo: evento.active, direccion });
    this.recargar();
  }

  /** Pide otra página (o cambia el tamaño de página). */
  protected onPagina(evento: PaginacionRequest): void {
    this.paginaActual.set(evento.page);
    this.tamano.set(evento.size);
    this.sincronizarUrl();
    this.cargar();
  }

  /** Quita todos los filtros y vuelve a la primera página. */
  protected limpiarFiltros(): void {
    this.estado.set('');
    this.prioridad.set('');
    this.tecnico.set('');
    this.rango.set({ desde: null, hasta: null });
    this.orden.set({ campo: 'creadoEn', direccion: 'desc' });
    this.recargar();
  }

  /** Vuelve a consultar la lista con los criterios actuales. */
  protected recargar(): void {
    this.paginaActual.set(0);
    this.sincronizarUrl();
    this.cargar();
  }

  /** Lee filtros, orden y página iniciales desde los query params de la URL. */
  private hidratarDesdeUrl(): void {
    const params = this.route.snapshot.queryParamMap;
    const estado = params.get('estado');
    const prioridad = params.get('prioridad');
    const tecnicoId = params.get('tecnicoId');
    const desde = this.parsearFechaLocal(params.get('desde'));
    const hasta = this.parsearFechaLocal(params.get('hasta'));
    const page = Number(params.get('page'));
    const size = Number(params.get('size'));
    const sort = params.get('sort');

    if (estado) {
      this.estado.set(estado as EstadoTicket);
    }
    if (prioridad) {
      this.prioridad.set(prioridad);
    }
    if (tecnicoId && this.muestraTecnicos()) {
      this.tecnico.set(tecnicoId);
    }
    if (desde || hasta) {
      this.rango.set({ desde, hasta });
    }
    if (Number.isInteger(page) && page >= 0) {
      this.paginaActual.set(page);
    }
    if (Number.isInteger(size) && size > 0) {
      this.tamano.set(size);
    }
    if (sort && sort.includes(',')) {
      const [campo, direccion] = sort.split(',');
      if (campo && (direccion === 'asc' || direccion === 'desc')) {
        this.orden.set({ campo, direccion });
      }
    }
  }

  /** Refleja los filtros, el orden y la página activos en la URL sin apilar historial. */
  private sincronizarUrl(): void {
    const { desde, hasta } = this.rango();
    const { campo, direccion } = this.orden();
    const sort = campo === 'creadoEn' && direccion === 'desc' ? null : `${campo},${direccion}`;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        estado: this.estado() || null,
        prioridad: this.prioridad() || null,
        tecnicoId: this.muestraTecnicos() ? this.tecnico() || null : null,
        desde: desde ? aIsoFecha(desde) : null,
        hasta: hasta ? aIsoFecha(hasta) : null,
        page: this.paginaActual() > 0 ? this.paginaActual() : null,
        size: this.tamano() !== 10 ? this.tamano() : null,
        sort,
      },
      replaceUrl: true,
    });
  }

  /** Convierte `YYYY-MM-DD` en un `Date` local (o `null` si no es válido). */
  private parsearFechaLocal(valor: string | null): Date | null {
    if (!valor) {
      return null;
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
    if (!match) {
      return null;
    }

    const fecha = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(fecha.getTime()) ? null : fecha;
  }

  /* --------------------------------------------------------------------- */
  /* Consultas                                                               */
  /* --------------------------------------------------------------------- */

  /** Consulta la página de tickets con los filtros, la paginación y el orden. */
  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.ticketService.listar(this.filtros()).subscribe({
      next: (pagina) => {
        this.pagina.set(pagina);
        this.cargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.error.set(err.message);
        this.cargando.set(false);
      },
    });
  }

  /** Carga los catálogos que alimentan los filtros de estado y prioridad. */
  private cargarCatalogos(): void {
    this.catalogosService.estados().subscribe({
      next: (estados) => this.catalogoEstados.set(estados),
      error: () => this.catalogoEstados.set([]),
    });

    this.catalogosService.prioridades().subscribe({
      next: (prioridades) => this.catalogoPrioridades.set(prioridades),
      error: () => this.catalogoPrioridades.set([]),
    });
  }

  /** Carga el directorio de técnicos para el filtro por técnico. */
  private cargarTecnicos(): void {
    this.directorioService.usuarios('TECNICO').subscribe({
      next: (usuarios) => this.tecnicos.set(usuarios),
      error: () => this.tecnicos.set([]),
    });
  }
}
