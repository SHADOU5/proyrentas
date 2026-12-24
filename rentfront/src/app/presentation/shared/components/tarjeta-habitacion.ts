import { Component, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { Habitacion, TIPOS } from '../../../domain/models';

/** Dibujo que se muestra cuando la habitación no tiene foto. */
export const SIN_FOTO = '/sin-foto.svg';

/** Si la foto no carga, la cambia por el dibujo. */
export function usarSinFoto(evento: Event): void {
  const imagen = evento.target as HTMLImageElement;
  if (!imagen.src.endsWith(SIN_FOTO)) imagen.src = SIN_FOTO;
}

@Component({
  selector: 'app-tarjeta-habitacion',
  imports: [CurrencyPipe, RouterLink],
  template: `
    @let h = habitacion();
    <article class="tarjeta">
      <a [routerLink]="enlace() ?? ['/habitaciones', h.id]" class="tarjeta-imagen">
        <img [src]="servicio.fotosDe(h)[0] || sinFoto" [alt]="h.titulo" (error)="usarSinFoto($event)" />
      </a>
      <div class="tarjeta-cuerpo">
        <p class="precio">{{ h.precioMensual | currency: 'PEN' : 'S/' }} <small>/ mes</small></p>
        <h3><a [routerLink]="enlace() ?? ['/habitaciones', h.id]">{{ h.titulo }}</a></h3>
        <p class="ubicacion">
          {{ h.distrito.nombre }}, {{ h.distrito.provincia.nombre }}, {{ h.distrito.provincia.region.nombre }}
        </p>
        <p class="detalle">
          {{ tipos[h.tipo] }}@if (h.cantidadCamas) {, {{ h.cantidadCamas }} {{ h.cantidadCamas === 1 ? 'cama' : 'camas' }}}
        </p>
        <ng-content />
      </div>
    </article>
  `,
})
export class TarjetaHabitacion {
  protected readonly servicio = inject(HabitacionesUseCases);
  protected readonly tipos = TIPOS;
  readonly habitacion = input.required<Habitacion>();
  readonly enlace = input<unknown[] | null>(null);
  protected readonly sinFoto = SIN_FOTO;
  protected readonly usarSinFoto = usarSinFoto;
}