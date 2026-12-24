import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthUseCases } from './application/use-cases/auth.use-cases';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="barra">
      <a [routerLink]="inicio()" class="marca"><img src="rentas-logo.png" alt="" width="36" height="36" /> <span>Rentas</span></a>
      <nav>
        @if (auth.autenticado()) {
          @if (auth.usuario()) {
            <!-- Solo se ve fuera del panel, para poder regresar. -->
            <a
              [routerLink]="inicio()"
              routerLinkActive
              #panel="routerLinkActive"
              [routerLinkActiveOptions]="{ exact: true }"
              [hidden]="panel.isActive"
            >Volver al panel</a>
          }
          <a routerLink="/perfil" routerLinkActive="activo">{{ auth.usuario()?.nombre ?? 'Perfil' }}</a>
          <button class="enlace" (click)="auth.logout()">Salir</button>
        } @else {
          <a routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">Buscar</a>
          <a routerLink="/login" routerLinkActive="activo">Iniciar sesión</a>
          <a routerLink="/registro" class="boton chico">Registrarse</a>
        }
      </nav>
    </header>
    <main class="contenido">
      <router-outlet />
    </main>
    <footer class="pie-marca">
      <a [routerLink]="inicio()"><img src="rentas-logo.png" alt="" width="32" height="32" /> Rentas</a>
      <span>Alquileres por ubicación</span>
    </footer>
  `,
})
export class App {
  protected readonly auth = inject(AuthUseCases);

  /** Página principal de cada uno: el panel si inició sesión, o el buscador si es visitante. */
  protected readonly inicio = computed(() => {
    if (!this.auth.usuario()) return '/';
    return this.auth.esAdmin() ? '/admin' : '/mis-habitaciones';
  });
}