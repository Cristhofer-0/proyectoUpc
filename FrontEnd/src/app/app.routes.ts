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
    path: '',
    component: Layout,
    children: [
      {
        path: '',
        title: 'proyectoUpc',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'dashboard',
        title: 'Dashboard',
        canActivate: [authGuard],
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
