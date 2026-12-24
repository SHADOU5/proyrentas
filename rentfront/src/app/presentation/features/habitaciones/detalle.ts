import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Habitacion, TIPOS } from '../../../domain/models';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { SIN_FOTO, usarSinFoto } from '../../shared/components/tarjeta-habitacion';

@Component({
  selector: 'app-detalle',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <a routerLink="/" class="volver">← Volver a la búsqueda</a>
    @if (error()) {
      <p class="alerta error">{{ error() }}</p>
    } @else if (habitacion(); as h) {
      <article class="detalle">
        <div>
          @let fotos = servicio.fotosDe(h);
          <img [src]="fotos[actual()] || sinFoto" [alt]="h.titulo" class="detalle-imagen" (error)="usarSinFoto($event)" />
          @if (fotos.length > 1) {
            <div class="miniaturas">
              @for (foto of fotos; track foto) {
                <button type="button" [class.activa]="$index === actual()" (click)="actual.set($index)">
                  <img [src]="foto" [alt]="'Ver foto ' + ($index + 1)" (error)="usarSinFoto($event)" />
                </button>
              }
            </div>
          }
        </div>
        <div>
          <h1>{{ h.titulo }}</h1>
          <p class="precio grande">{{ h.precioMensual | currency: 'PEN' : 'S/' }} <small>/ mes</small></p>
          <p class="ubicacion">
            {{ h.distrito.nombre }}, {{ h.distrito.provincia.nombre }}, {{ h.distrito.provincia.region.nombre }}
          </p>
          <p><strong>Tipo:</strong> {{ tipos[h.tipo] }}</p>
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
  protected readonly servicio = inject(HabitacionesUseCases);
  /** Viene del parámetro :id de la ruta. */
  readonly id = input.required<string>();

  protected readonly tipos = TIPOS;
  /** Posición de la foto que se está viendo en grande. */
  protected readonly actual = signal(0);
  protected readonly sinFoto = SIN_FOTO;
  protected readonly usarSinFoto = usarSinFoto;
  protected readonly habitacion = signal<Habitacion | null>(null);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (h) => this.habitacion.set(h),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }
}