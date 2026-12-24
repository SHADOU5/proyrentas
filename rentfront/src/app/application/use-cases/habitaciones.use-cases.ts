import { Injectable, inject } from '@angular/core';
import { HabitacionRequest } from '../../domain/models';
import { HabitacionService } from '../../infrastructure/http/habitacion.service';

export interface FiltrosBusqueda {
  region?: string | null;
  provincia?: string | null;
  distrito?: string | null;
}

/** Room use cases exposed to presentation. */
@Injectable({ providedIn: 'root' })
export class HabitacionesUseCases {
  private readonly api = inject(HabitacionService);

  buscar(filtros: FiltrosBusqueda) { return this.api.buscar(filtros); }
  obtener(id: number) { return this.api.obtener(id); }
  mias() { return this.api.mias(); }
  crear(datos: HabitacionRequest) { return this.api.crear(datos); }
  actualizar(id: number, datos: HabitacionRequest) { return this.api.actualizar(id, datos); }
  cambiarPublicacion(id: number, publicada: boolean) { return this.api.cambiarPublicacion(id, publicada); }
  eliminar(id: number) { return this.api.eliminar(id); }
}
