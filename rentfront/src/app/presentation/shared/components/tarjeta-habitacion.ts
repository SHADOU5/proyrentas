import { Component, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Habitacion } from '../../../domain/models';

@Component({
  selector: 'app-tarjeta-habitacion',
  imports: [CurrencyPipe, RouterLink],
  template: `
    @let h = habitacion();
    <article class="tarjeta">
      <a [routerLink]="enlace() ?? ['/habitaciones', h.id]" class="tarjeta-imagen">
        @if (h.urlImagen) {
          <img [src]="h.urlImagen" [alt]="h.titulo" loading="lazy" />
        } @else {
          <div class="sin-imagen">Sin foto</div>
        }
      </a>
      <div class="tarjeta-cuerpo">
        <p class="precio">{{ h.precioMensual | currency: 'PEN' : 'S/ ' }} <small>/ mes</small></p>
        <h3><a [routerLink]="enlace() ?? ['/habitaciones', h.id]">{{ h.titulo }}</a></h3>
        <p class="ubicacion">
          {{ h.distrito.nombre }}, {{ h.distrito.provincia.nombre }}, {{ h.distrito.provincia.region.nombre }}
        </p>
        @if (h.cantidadCamas) {
          <p class="detalle">{{ h.cantidadCamas }} {{ h.cantidadCamas === 1 ? 'cama' : 'camas' }}</p>
        }
        <ng-content />
      </div>
    </article>
  `,
})
export class TarjetaHabitacion {
  readonly habitacion = input.required<Habitacion>();
  readonly enlace = input<unknown[] | null>(null);
}
