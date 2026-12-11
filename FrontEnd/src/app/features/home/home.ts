import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { APP_CONFIG } from '../../core/config/app-config';
import { MENU_ENTRIES, MenuEntry, MenuSection } from '../../layout/menu';
import { Button } from '../../shared/ui/button/button';
import { PageHeader } from '../../shared/ui/page-header/page-header';

/**
 * Un paso del ciclo de vida de un ticket, tal como lo ve el usuario.
 */
interface Paso {
  /** Posición del paso en el flujo (1, 2, 3). */
  numero: number;
  /** Nombre del paso. */
  titulo: string;
  /** Qué ocurre en este paso. */
  detalle: string;
}

/**
 * Área del sistema tal como se pinta en la pantalla de inicio.
 */
interface AreaInicio {
  /** Nombre del área. */
  etiqueta: string;
  /** Descripción breve del área. */
  descripcion: string;
  /** Ruta del área. */
  ruta: string;
  /** Grupo al que pertenece (operación o administración). */
  seccion: MenuSection;
  /** Qué se puede hacer en el área. */
  detalle: readonly string[];
}

/**
 * Áreas del sistema que se ofrecen en la pantalla de inicio.
 *
 * Reutiliza la lista declarativa del menú lateral (`layout/menu.ts`), de modo
 * que inicio y menú muestran **las mismas** secciones, y añade el alta de
 * ticket, que es la acción principal del solicitante.
 */
const AREAS: readonly MenuEntry[] = [
  {
    etiqueta: 'Registrar ticket',
    descripcion: 'Reporta una incidencia: título, descripción, categoría y prioridad.',
    ruta: '/tickets/nuevo',
    roles: ['SOLICITANTE'],
    seccion: 'operacion',
    exacto: true,
  },
  ...MENU_ENTRIES.filter((entrada) => entrada.etiqueta !== 'Inicio'),
];

/**
 * Los tres pasos del ciclo de vida de un ticket.
 *
 * Es la explicación mínima del dominio: qué pasa después de registrar un
 * ticket y hasta dónde llega el seguimiento.
 */
const PASOS: readonly Paso[] = [
  {
    numero: 1,
    titulo: 'Registra',
    detalle: 'El solicitante describe la incidencia, elige la categoría y la prioridad.',
  },
  {
    numero: 2,
    titulo: 'Analiza',
    detalle: 'El técnico revisa el caso, lo asigna y deja cada avance en la bitácora.',
  },
  {
    numero: 3,
    titulo: 'Resuelve',
    detalle: 'La solución se valida, se cierra el SLA y el ticket queda archivado.',
  },
];

/**
 * Qué se puede hacer en cada área.
 *
 * Es el contenido que distingue una tarjeta de una sección de una mera
 * "opción" de menú: la tarjeta dice qué hay dentro, no sólo a dónde lleva.
 */
const DETALLE: Readonly<Record<string, readonly string[]>> = {
  '/tickets/nuevo': [
    'Describe el problema: título, detalle y categoría.',
    'Elige la prioridad; el SLA se calcula al registrarlo.',
  ],
  '/tickets/mios': [
    'Consulta el estado y el SLA de cada ticket tuyo.',
    'Comenta, pide cambios y reabre tickets resueltos.',
  ],
  '/tickets': [
    'Bandeja completa con filtros por estado, prioridad, técnico y fecha.',
    'Asigna, cambia el estado y registra cada avance en la bitácora.',
  ],
  '/tablero': [
    'Volumen de tickets y cumplimiento del SLA.',
    'Tiempos de primera respuesta y de resolución.',
  ],
  '/admin/catalogos': [
    'Categorías, prioridades y estados del ciclo de vida.',
    'Alta y edición de los catálogos del sistema.',
  ],
  '/admin/usuarios': [
    'Alta de usuarios y asignación de roles.',
    'Activación y desactivación de cuentas.',
  ],
};

/**
 * Pantalla de inicio.
 *
 * Es el **panel de trabajo** del sistema de tickets, no un menú de opciones:
 *
 * 1. **Acción principal**: lo primero que hace el usuario según su rol
 *    (registrar un ticket o abrir la bandeja de trabajo).
 * 2. **Ciclo de vida**: cómo avanza un ticket, de principio a fin.
 * 3. **Otras áreas**: el resto de secciones que su rol puede usar.
 *
 * Las secciones salen de la misma lista que el menú lateral
 * (`layout/menu.ts`), de modo que inicio y menú nunca se desincronizan.
 */
@Component({
  selector: 'app-home',
  imports: [RouterLink, Button, PageHeader],
  templateUrl: './home.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly auth = inject(AuthService);

  /** Texto de apoyo de la cabecera: qué es el sistema y qué se hace con él. */
  protected readonly subtitulo = computed(
    () => `${APP_CONFIG.appDescription}: registra, asigna y sigue cada incidencia hasta el cierre.`,
  );

  /** Los tres pasos del ciclo de vida de un ticket. */
  protected readonly pasos = PASOS;

  /** Áreas del sistema visibles para el rol del usuario actual. */
  protected readonly areas = computed<AreaInicio[]>(() => {
    const actuales = new Set(this.auth.roles().map((rol) => rol.toUpperCase()));
    const permitidas = AREAS.filter((area) =>
      area.roles.some((rol) => actuales.has(rol.toUpperCase())),
    );

    return permitidas.map((area) => ({
      etiqueta: area.etiqueta,
      descripcion: area.descripcion,
      ruta: area.ruta,
      seccion: area.seccion ?? 'operacion',
      detalle: DETALLE[area.ruta] ?? [],
    }));
  });

  /** La primera acción del rol: registrar un ticket o abrir la bandeja. */
  protected readonly principal = computed<AreaInicio | undefined>(() => this.areas()[0]);

  /** El resto de áreas del rol, que se pintan como tarjetas. */
  protected readonly secundarias = computed<AreaInicio[]>(() => this.areas().slice(1));

  /** Texto del botón de la acción principal. */
  protected readonly etiquetaAccion = computed(() =>
    this.principal()?.ruta === '/tickets/nuevo' ? 'Registrar ticket' : 'Abrir bandeja de tickets',
  );
}
