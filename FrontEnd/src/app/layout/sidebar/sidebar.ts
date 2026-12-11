import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { MENU_ENTRIES, MenuEntry } from '../menu';

/**
 * Barra lateral con el **menú por rol**.
 *
 * El menú se construye desde la lista declarativa `MENU_ENTRIES`
 * (`layout/menu.ts`), donde cada entrada declara los roles que pueden
 * verla. Aquí sólo se filtran las entradas contra los roles de la sesión:
 *
 * - cada usuario ve **únicamente** las opciones de su rol (PM-01);
 * - si el usuario no tiene ninguna entrada permitted, el menú **no se
 *   pinta** (no queda una columna vacía);
 * - como la lista se recalcula con el signal `roles()` de `AuthService`, el
 *   menú se actualiza solo al iniciar o cerrar sesión.
 */
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  private readonly auth = inject(AuthService);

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
}
