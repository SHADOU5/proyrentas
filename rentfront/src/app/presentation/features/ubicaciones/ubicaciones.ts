import { Component, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { UbicacionesUseCases } from '../../../application/use-cases/ubicaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { SeleccionUbicacion, SelectorUbicacion } from '../../shared/components/selector-ubicacion';

@Component({
  selector: 'app-ubicaciones',
  imports: [FormsModule, SelectorUbicacion],
  template: `
    <section class="panel">
      <h1>Ubicaciones</h1>
      <p>Elige una región y provincia existentes para agregar debajo de ellas, o crea una región nueva.</p>
      <app-selector-ubicacion textoVacio="Elegir…" (cambio)="seleccion.set($event)" />

      <div class="crear-ubicacion">
        <form (submit)="$event.preventDefault(); crearRegion()">
          <label>Nueva región <input name="region" [(ngModel)]="nuevaRegion" /></label>
          <button class="boton chico" [disabled]="!nuevaRegion.trim()">Agregar región</button>
        </form>
        <form (submit)="$event.preventDefault(); crearProvincia()">
          <label>
            Nueva provincia en {{ seleccion().region?.nombre ?? '(elige una región)' }}
            <input name="provincia" [(ngModel)]="nuevaProvincia" [disabled]="!seleccion().region" />
          </label>
          <button class="boton chico" [disabled]="!seleccion().region || !nuevaProvincia.trim()">Agregar provincia</button>
        </form>
        <form (submit)="$event.preventDefault(); crearDistrito()">
          <label>
            Nuevo distrito en {{ seleccion().provincia?.nombre ?? '(elige una provincia)' }}
            <input name="distrito" [(ngModel)]="nuevoDistrito" [disabled]="!seleccion().provincia" />
          </label>
          <button class="boton chico" [disabled]="!seleccion().provincia || !nuevoDistrito.trim()">Agregar distrito</button>
        </form>
      </div>
      @if (mensaje()) {
        <p class="alerta exito">{{ mensaje() }}</p>
      }
      @if (error()) {
        <p class="alerta error">{{ error() }}</p>
      }
    </section>
  `,
})
export class Ubicaciones {
  private readonly servicio = inject(UbicacionesUseCases);
  private readonly selector = viewChild.required(SelectorUbicacion);

  protected readonly seleccion = signal<SeleccionUbicacion>({ region: null, provincia: null, distrito: null });
  protected readonly mensaje = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected nuevaRegion = '';
  protected nuevaProvincia = '';
  protected nuevoDistrito = '';

  protected crearRegion(): void {
    this.ejecutar(this.servicio.crearRegion(this.nuevaRegion.trim()), () => (this.nuevaRegion = ''));
  }

  protected crearProvincia(): void {
    const region = this.seleccion().region!;
    this.ejecutar(this.servicio.crearProvincia(region.id, this.nuevaProvincia.trim()), () => (this.nuevaProvincia = ''));
  }

  protected crearDistrito(): void {
    const provincia = this.seleccion().provincia!;
    this.ejecutar(this.servicio.crearDistrito(provincia.id, this.nuevoDistrito.trim()), () => (this.nuevoDistrito = ''));
  }

  private ejecutar(peticion: Observable<{ nombre: string }>, limpiar: () => void): void {
    this.mensaje.set(null);
    this.error.set(null);
    peticion.subscribe({
      next: (creado) => {
        this.mensaje.set(`"${creado.nombre}" agregado`);
        limpiar();
        this.selector().recargar();
      },
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }
}
