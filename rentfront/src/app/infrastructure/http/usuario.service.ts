import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';
import { Usuario } from '../../domain/models';

/** Gestión de cuentas. El backend solo la permite al administrador. */
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/admin/usuarios`;

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.url);
  }

  cambiarBloqueo(id: number, bloqueado: boolean): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.url}/${id}/bloqueo`, { bloqueado });
  }
}