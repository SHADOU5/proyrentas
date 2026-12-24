import { Routes } from '@angular/router';
import { adminGuard } from './infrastructure/auth/admin.guard';
import { authGuard } from './infrastructure/auth/auth.guard';

export const routes: Routes = [
  { path: '', title: 'Rentas · Buscar', loadComponent: () => import('./presentation/features/habitaciones/buscar').then((m) => m.Buscar) },
  { path: 'habitaciones/:id', title: 'Rentas · Alquiler', loadComponent: () => import('./presentation/features/habitaciones/detalle').then((m) => m.Detalle) },
  { path: 'login-administrador', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', title: 'Rentas · Iniciar sesión', loadComponent: () => import('./presentation/features/auth/login').then((m) => m.Login) },
  { path: 'terminos', title: 'Rentas · Términos', loadComponent: () => import('./presentation/features/auth/legal').then((m) => m.Terminos) },
  { path: 'privacidad', title: 'Rentas · Privacidad', loadComponent: () => import('./presentation/features/auth/legal').then((m) => m.Privacidad) },
  { path: 'registro', title: 'Rentas · Registro', loadComponent: () => import('./presentation/features/auth/registro').then((m) => m.Registro) },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: 'mis-habitaciones', title: 'Rentas · Mis alquileres', loadComponent: () => import('./presentation/features/habitaciones/mis-habitaciones').then((m) => m.MisHabitaciones) },
      { path: 'mis-habitaciones/nueva', title: 'Rentas · Nuevo alquiler', loadComponent: () => import('./presentation/features/habitaciones/habitacion-form').then((m) => m.HabitacionForm) },
      { path: 'mis-habitaciones/:id/editar', title: 'Rentas · Editar alquiler', loadComponent: () => import('./presentation/features/habitaciones/habitacion-form').then((m) => m.HabitacionForm) },
      { path: 'perfil', title: 'Rentas · Mi perfil', loadComponent: () => import('./presentation/features/auth/perfil').then((m) => m.Perfil) },
    ],
  },
  {
    path: '',
    canActivate: [adminGuard],
    children: [
      { path: 'admin', title: 'Rentas · Administración', loadComponent: () => import('./presentation/features/admin/admin').then((m) => m.Admin) },
      { path: 'ubicaciones', title: 'Rentas · Ubicaciones', loadComponent: () => import('./presentation/features/ubicaciones/ubicaciones').then((m) => m.Ubicaciones) },
    ],
  },
  { path: '**', redirectTo: '' },
];