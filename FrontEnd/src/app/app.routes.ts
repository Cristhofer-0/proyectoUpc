import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth-guard';
import { roleGuard } from './core/auth/role-guard';
import { Layout } from './layout/layout';

export const routes: Routes = [
  {
    // Fuera del shell: la página de acceso ocupa toda la pantalla.
    path: 'login',
    title: 'Iniciar sesión',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    // Acceso denegado: el usuario tiene sesión pero su rol no tiene permiso.
    path: '403',
    title: 'Acceso denegado',
    loadComponent: () =>
      import('./features/errors/access-denied/access-denied').then((m) => m.AccessDenied),
  },
  {
    path: 'not-found',
    title: 'Página no encontrada',
    loadComponent: () => import('./features/errors/not-found/not-found').then((m) => m.NotFound),
  },
  {
    path: '',
    component: Layout,
    children: [
      {
        // Inicio: resumen del sistema con las áreas del rol del usuario.
        path: '',
        title: 'SIGET — Sistema de Gestión de Tickets de Soporte Técnico',
        canActivate: [authGuard],
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        // Tablero de indicadores (HU-009). Ruta **canónica**: `/tablero`, la
        // que usa el menú lateral (`layout/menu.ts`).
        path: 'tablero',
        title: 'Tablero de indicadores',
        canActivate: [authGuard, roleGuard],
        data: { roles: ['COORDINADOR', 'ADMINISTRADOR'] },
        loadComponent: () =>
          import('./features/dashboard/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        // Ruta anterior del tablero: se redirige a la canónica para no
        // romper los enlaces y marcadores que existieran con `/dashboard`.
        path: 'dashboard',
        redirectTo: 'tablero',
        pathMatch: 'full',
      },
      {
        // El orden importa: `tickets/nuevo` y `tickets/mios` deben declararse
        // ANTES que `tickets/:id`, porque `:id` también capturaría "nuevo" y
        // "mios".
        path: 'tickets/nuevo',
        title: 'Registrar ticket',
        canActivate: [authGuard, roleGuard],
        data: { roles: ['SOLICITANTE'] },
        loadComponent: () => import('./features/tickets/ticket-form/ticket-form').then((m) => m.TicketForm),
      },
      {
        // Vista personal del solicitante: mismo componente que la bandeja
        // general, con `data.ambito` = 'mios'.
        path: 'tickets/mios',
        title: 'Mis tickets',
        canActivate: [authGuard, roleGuard],
        data: { roles: ['SOLICITANTE'], ambito: 'mios' },
        loadComponent: () => import('./features/tickets/ticket-list/ticket-list').then((m) => m.TicketList),
      },
      {
        // Bandeja general del equipo de soporte técnico.
        path: 'tickets',
        title: 'Tickets',
        canActivate: [authGuard, roleGuard],
        data: { roles: ['TECNICO', 'COORDINADOR', 'ADMINISTRADOR'], ambito: 'todos' },
        loadComponent: () => import('./features/tickets/ticket-list/ticket-list').then((m) => m.TicketList),
      },
      {
        // Detalle del ticket: lo pueden abrir todos los roles con sesión; el
        // backend concede (o deniega con un 403) el acceso a cada ticket.
        path: 'tickets/:id',
        title: 'Detalle del ticket',
        canActivate: [authGuard, roleGuard],
        data: { roles: ['SOLICITANTE', 'TECNICO', 'COORDINADOR', 'ADMINISTRADOR'] },
        loadComponent: () =>
          import('./features/tickets/ticket-detail/ticket-detail').then((m) => m.TicketDetail),
      },
      {
        // Administración de los catálogos: categorías, prioridades y estados
        // (HU-008). Sólo el administrador.
        path: 'admin/catalogos',
        title: 'Catálogos',
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () =>
          import('./features/catalogs/catalog-admin/catalog-admin').then((m) => m.CatalogAdmin),
      },
      {
        // Administración de usuarios y roles (HU-011). Sólo el administrador.
        path: 'admin/usuarios',
        title: 'Usuarios',
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () =>
          import('./features/users/user-admin/user-admin').then((m) => m.UserAdmin),
      },
    ],
  },
  { path: '**', redirectTo: 'not-found' },
];
