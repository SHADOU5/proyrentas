import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Habitacion } from '../../../domain/models';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';

@Component({
  selector: 'app-detalle',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <a routerLink="/" class="volver">← Volver a la búsqueda</a>
    @if (error()) {
      <p class="alerta error">{{ error() }}</p>
    } @else if (habitacion(); as h) {
      <article class="detalle">
        @if (h.urlImagen) {
          <img [src]="h.urlImagen" [alt]="h.titulo" class="detalle-imagen" />
        }
        <div>
          <h1>{{ h.titulo }}</h1>
          <p class="precio grande">{{ h.precioMensual | currency: 'PEN' : 'S/ ' }} <small>/ mes</small></p>
          <p class="ubicacion">
            {{ h.distrito.nombre }}, {{ h.distrito.provincia.nombre }}, {{ h.distrito.provincia.region.nombre }}
          </p>
          @if (h.direccion) {
            <p><strong>Dirección:</strong> {{ h.direccion }}</p>
          }
          @if (h.cantidadCamas) {
            <p><strong>Camas:</strong> {{ h.cantidadCamas }}</p>
          }
          <p class="descripcion">{{ h.descripcion }}</p>
          <div class="contacto">
            <p><strong>Contacto:</strong> {{ h.propietario.nombre }}</p>
            <a class="boton" [href]="'tel:' + h.telefonoContacto">Llamar al {{ h.telefonoContacto }}</a>
          </div>
          <p class="nota">Publicado el {{ h.fechaCreacion | date: 'longDate' }}</p>
        </div>
      </article>
    } @else {
      <p class="estado">Cargando…</p>
    }
  `,
})
export class Detalle implements OnInit {
  private readonly servicio = inject(HabitacionesUseCases);
  /** Viene del parámetro :id de la ruta. */
  readonly id = input.required<string>();

  protected readonly habitacion = signal<Habitacion | null>(null);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (h) => this.habitacion.set(h),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }
}
