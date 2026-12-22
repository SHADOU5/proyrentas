import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', title: 'Rentas · Buscar', loadComponent: () => import('./pages/buscar').then((m) => m.Buscar) },
  { path: 'habitaciones/:id', title: 'Rentas · Habitación', loadComponent: () => import('./pages/detalle').then((m) => m.Detalle) },
  { path: 'login', title: 'Rentas · Iniciar sesión', loadComponent: () => import('./pages/login').then((m) => m.Login) },
  { path: 'registro', title: 'Rentas · Registro', loadComponent: () => import('./pages/registro').then((m) => m.Registro) },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: 'mis-habitaciones', title: 'Rentas · Mis habitaciones', loadComponent: () => import('./pages/mis-habitaciones').then((m) => m.MisHabitaciones) },
      { path: 'mis-habitaciones/nueva', title: 'Rentas · Nueva habitación', loadComponent: () => import('./pages/habitacion-form').then((m) => m.HabitacionForm) },
      { path: 'mis-habitaciones/:id/editar', title: 'Rentas · Editar habitación', loadComponent: () => import('./pages/habitacion-form').then((m) => m.HabitacionForm) },
      { path: 'perfil', title: 'Rentas · Mi perfil', loadComponent: () => import('./pages/perfil').then((m) => m.Perfil) },
      { path: 'ubicaciones', title: 'Rentas · Ubicaciones', loadComponent: () => import('./pages/ubicaciones').then((m) => m.Ubicaciones) },
    ],
  },
  { path: '**', redirectTo: '' },
];
