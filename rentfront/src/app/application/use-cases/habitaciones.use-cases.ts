import { Injectable, inject } from '@angular/core';
import { Habitacion, HabitacionRequest } from '../../domain/models';
import { HabitacionService } from '../../infrastructure/http/habitacion.service';

export interface FiltrosBusqueda {
  region?: string | null;
  provincia?: string | null;
  distrito?: string | null;
}

/** Casos de uso de los alquileres para las pantallas. */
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
  subirFoto(id: number, archivo: File) { return this.api.subirFoto(id, archivo); }
  quitarFoto(id: number, nombre: string) { return this.api.quitarFoto(id, nombre); }
  urlFoto(nombre: string) { return this.api.urlFoto(nombre); }

  /** Direcciones de las fotos de un anuncio. Los anuncios antiguos pueden tener solo un enlace. */
  fotosDe(h: Habitacion): string[] {
    if (h.fotos.length) return h.fotos.map((nombre) => this.api.urlFoto(nombre));
    return h.urlImagen ? [h.urlImagen] : [];
  }
}