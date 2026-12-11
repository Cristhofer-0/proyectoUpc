import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { InitialsPipe } from '../../shared/pipes/initials-pipe';
import { ETIQUETA_ROL, MENU_ENTRIES, MenuEntry } from '../menu';

/** Clave de `localStorage` donde se recuerda si la barra lateral está contraída. */
export const SIDEBAR_COLLAPSED_KEY = 'siget.sidebar.colapsado';

/**
 * Barra lateral con el **menú por rol** y soporte para contraer/expandir.
 *
 * El menú se construye desde la lista declarativa `MENU_ENTRIES`
 * (`layout/menu.ts`), donde cada entrada declara los roles que pueden
 * verla. Aquí sólo se filtran las entradas contra los roles de la sesión:
 *
 * - cada usuario ve **únicamente** las opciones de su rol (PM-01);
 * - si el usuario no tiene ninguna entrada permitida, el menú **no se
 *   pinta** (no queda una columna vacía);
 * - como la lista se recalcula con el signal `roles()` de `AuthService`, el
 *   menú se actualiza solo al iniciar o cerrar sesión;
 * - en escritorio el usuario puede alternar entre modo expandido (icono +
 *   texto) y modo compacto (solo iconos), persistiendo su preferencia.
 */
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, InitialsPipe],
  templateUrl: './sidebar.html',
  host: { class: 'block md:flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  protected readonly auth = inject(AuthService);

  /** Rótulo legible de cada rol, para los badges del perfil. */
  protected readonly etiquetasRol = ETIQUETA_ROL;

  /** Estado contraído (solo iconos) de la barra lateral en escritorio. */
  protected readonly colapsado = signal<boolean>(this.leerEstadoColapsado());

  /**
   * Entradas del menú visibles para el usuario actual.
   *
   * La comparación de roles no distingue mayúsculas y minúsculas, igual que
   * hace `AuthService.hasRole()`.
   */
  protected readonly entradas = computed<MenuEntry[]>(() => {
    const actuales = new Set(this.auth.roles().map((rol) => rol.toUpperCase()));

    return MENU_ENTRIES.filter((entrada) =>
      entrada.roles.some((rol) => actuales.has(rol.toUpperCase())),
    );
  });

  /** Entradas de la sección operativa (Inicio, Tickets, Mis tickets, Tablero). */
  protected readonly entradasOperacion = computed<MenuEntry[]>(() =>
    this.entradas().filter((entrada) => entrada.seccion === 'operacion'),
  );

  /** Entradas de la sección administrativa (Catálogos, Usuarios). */
  protected readonly entradasAdmin = computed<MenuEntry[]>(() =>
    this.entradas().filter((entrada) => entrada.seccion === 'administracion'),
  );

  /** Alterna entre la vista expandida y la vista compacta de solo iconos. */
  protected alternarColapso(): void {
    const siguiente = !this.colapsado();
    this.colapsado.set(siguiente);
    this.guardarEstadoColapsado(siguiente);
  }

  /** Cierra la sesión actual del usuario. */
  protected logout(): void {
    this.auth.logout();
  }

  private leerEstadoColapsado(): boolean {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private guardarEstadoColapsado(valor: boolean): void {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(valor));
    } catch {
      // Ignora errores de almacenamiento (modo privado o entorno sin localStorage).
    }
  }
}
