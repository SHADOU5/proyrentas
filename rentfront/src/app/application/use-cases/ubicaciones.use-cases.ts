import { Injectable, inject } from '@angular/core';
import { UbicacionService } from '../../infrastructure/http/ubicacion.service';

/** Location catalog use cases exposed to presentation. */
@Injectable({ providedIn: 'root' })
export class UbicacionesUseCases {
  private readonly api = inject(UbicacionService);

  regiones() { return this.api.regiones(); }
  provincias(regionId: number) { return this.api.provincias(regionId); }
  distritos(provinciaId: number) { return this.api.distritos(provinciaId); }
  crearRegion(nombre: string) { return this.api.crearRegion(nombre); }
  crearProvincia(regionId: number, nombre: string) { return this.api.crearProvincia(regionId, nombre); }
  crearDistrito(provinciaId: number, nombre: string) { return this.api.crearDistrito(provinciaId, nombre); }
}
