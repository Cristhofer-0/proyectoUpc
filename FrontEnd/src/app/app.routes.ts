import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth-guard';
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
        path: '',
        title: 'SIGET — Sistema de Gestión de Tickets de Soporte Técnico',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'dashboard',
        title: 'Tablero de indicadores',
        canActivate: [authGuard],
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
    ],
  },
  { path: '**', redirectTo: 'not-found' },
];
