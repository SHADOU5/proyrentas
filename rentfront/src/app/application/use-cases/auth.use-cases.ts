import { Injectable, inject } from '@angular/core';
import { AuthService } from '../../infrastructure/auth/auth.service';

/** Authentication actions exposed to presentation. */
@Injectable({ providedIn: 'root' })
export class AuthUseCases {
  private readonly session = inject(AuthService);
  readonly usuario = this.session.usuario;
  readonly autenticado = this.session.autenticado;
  readonly esAdmin = this.session.esAdmin;

  registrar(datos: Parameters<AuthService['registrar']>[0]) { return this.session.registrar(datos); }
  login(correo: string, clave: string) { return this.session.login(correo, clave); }
  cargarPerfil() { return this.session.cargarPerfil(); }
  actualizarPerfil(datos: Parameters<AuthService['actualizarPerfil']>[0]) { return this.session.actualizarPerfil(datos); }
  logout() { return this.session.logout(); }
  limpiarSesion() { return this.session.limpiarSesion(); }
}
