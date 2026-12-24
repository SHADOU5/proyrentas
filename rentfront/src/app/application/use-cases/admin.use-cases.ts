import { Injectable, inject } from '@angular/core';
import { HabitacionService } from '../../infrastructure/http/habitacion.service';
import { UsuarioService } from '../../infrastructure/http/usuario.service';

/** Casos de uso del administrador. */
@Injectable({ providedIn: 'root' })
export class AdminUseCases {
  private readonly anunciosApi = inject(HabitacionService);
  private readonly usuariosApi = inject(UsuarioService);

  anuncios() { return this.anunciosApi.todas(); }
  suspender(id: number, suspendida: boolean) { return this.anunciosApi.cambiarSuspension(id, suspendida); }
  eliminarAnuncio(id: number) { return this.anunciosApi.eliminar(id); }
  usuarios() { return this.usuariosApi.listar(); }
  bloquear(id: number, bloqueado: boolean) { return this.usuariosApi.cambiarBloqueo(id, bloqueado); }
}