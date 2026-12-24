import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthUseCases } from './application/use-cases/auth.use-cases';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="barra">
      <a routerLink="/" class="marca">Rentas de Alquiler de Cuarto</a>
      <nav>
        <a routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">Buscar</a>
        @if (auth.autenticado()) {
          @if (auth.esAdmin()) {
            <a routerLink="/admin" routerLinkActive="activo">Administración</a>
            <a routerLink="/ubicaciones" routerLinkActive="activo">Ubicaciones</a>
          } @else {
            <a routerLink="/mis-habitaciones" routerLinkActive="activo">Mis alquileres</a>
          }
          <a routerLink="/perfil" routerLinkActive="activo">{{ auth.usuario()?.nombre ?? 'Perfil' }}</a>
          <button class="enlace" (click)="auth.logout()">Salir</button>
        } @else {
          <a routerLink="/login" routerLinkActive="activo">Iniciar sesión</a>
          <a routerLink="/registro" class="boton chico">Registrarse</a>
        }
      </nav>
    </header>
    <main class="contenido">
      <router-outlet />
    </main>
  `,
})
export class App {
  protected readonly auth = inject(AuthUseCases);
}