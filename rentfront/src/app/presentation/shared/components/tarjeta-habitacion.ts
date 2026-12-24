import { Component, inject, input } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { Habitacion, TIPOS } from '../../../domain/models';
import { Favoritos } from '../favoritos';

/** Dibujo que se muestra cuando la habitación no tiene foto. */
export const SIN_FOTO = '/sin-foto.svg';

/** Si la foto no carga, la cambia por el dibujo. */
export function usarSinFoto(evento: Event): void {
  const imagen = evento.target as HTMLImageElement;
  if (!imagen.src.endsWith(SIN_FOTO)) imagen.src = SIN_FOTO;
}

@Component({
  selector: 'app-tarjeta-habitacion',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    @let h = habitacion();
    <article class="tarjeta">
      <a [routerLink]="['/habitaciones', h.id]" class="tarjeta-imagen">
        <img [src]="servicio.fotosDe(h)[0] || sinFoto" [alt]="h.titulo" (error)="usarSinFoto($event)" />
        <span class="tipo">{{ tipos[h.tipo] }}</span>
      </a>
      <div class="tarjeta-cuerpo">
        <h3><a [routerLink]="['/habitaciones', h.id]">{{ h.titulo }}</a></h3>
        <p class="precio">{{ h.precioMensual | currency: 'PEN' : 'S/' : '1.0-2' }} <small>/ mes</small></p>
        <p class="dato">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" /></svg>
          {{ h.distrito.nombre }}, {{ h.distrito.provincia.region.nombre }}
        </p>
        @if (h.cantidadCamas) {
          <p class="dato">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6M7 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" /></svg>
            {{ h.cantidadCamas }} {{ h.cantidadCamas === 1 ? 'cama' : 'camas' }}
          </p>
        }
        <div class="tarjeta-pie">
          <span>Subido el {{ h.fechaCreacion | date: 'd MMM' }}</span>
          <button
            type="button"
            class="corazon"
            [attr.aria-pressed]="favoritos.tiene(h.id)"
            [attr.aria-label]="'Favorito: ' + h.titulo"
            (click)="favoritos.alternar(h.id)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z" /></svg>
          </button>
        </div>
      </div>
    </article>
  `,
})
export class TarjetaHabitacion {
  protected readonly servicio = inject(HabitacionesUseCases);
  protected readonly favoritos = inject(Favoritos);
  protected readonly tipos = TIPOS;
  protected readonly sinFoto = SIN_FOTO;
  protected readonly usarSinFoto = usarSinFoto;
  readonly habitacion = input.required<Habitacion>();
}