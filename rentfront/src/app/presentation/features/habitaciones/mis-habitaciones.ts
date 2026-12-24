import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Habitacion } from '../../../domain/models';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { TarjetaHabitacion } from '../../shared/components/tarjeta-habitacion';

@Component({
  selector: 'app-mis-habitaciones',
  imports: [RouterLink, TarjetaHabitacion],
  template: `
    <div class="encabezado">
      <h1>Mis alquileres</h1>
      <a class="boton" routerLink="/mis-habitaciones/nueva">+ Nuevo alquiler</a>
    </div>
    @if (error()) {
      <p class="alerta error">{{ error() }}</p>
    }
    @if (cargando()) {
      <p class="estado">Cargando…</p>
    } @else if (habitaciones().length === 0) {
      <p class="estado">Todavía no has subido ningún alquiler.</p>
    } @else {
      <div class="grilla">
        @for (h of habitaciones(); track h.id) {
          <app-tarjeta-habitacion [habitacion]="h" [enlace]="['/mis-habitaciones', h.id, 'editar']">
            <p>
              <span class="etiqueta" [class.publicada]="h.publicada" [class.suspendida]="h.suspendida">
                {{ h.suspendida ? 'Suspendido' : h.publicada ? 'Publicado' : 'Borrador' }}
              </span>
            </p>
            @if (h.suspendida) {
              <p class="nota">El administrador suspendió este anuncio. Mientras tanto no puedes publicarlo.</p>
            }
            <div class="acciones">
              @if (!h.suspendida) {
                <button class="boton chico" (click)="alternar(h)">{{ h.publicada ? 'Retirar' : 'Publicar' }}</button>
              }
              <a class="boton chico secundario" [routerLink]="['/mis-habitaciones', h.id, 'editar']">Editar</a>
              <button class="boton chico peligro" (click)="eliminar(h)">Eliminar</button>
            </div>
          </app-tarjeta-habitacion>
        }
      </div>
    }
  `,
})
export class MisHabitaciones implements OnInit {
  private readonly servicio = inject(HabitacionesUseCases);

  protected readonly habitaciones = signal<Habitacion[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.servicio.mias().subscribe({
      next: (lista) => {
        this.habitaciones.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.cargando.set(false);
      },
    });
  }

  protected alternar(h: Habitacion): void {
    this.error.set(null);
    this.servicio.cambiarPublicacion(h.id, !h.publicada).subscribe({
      next: (actualizada) =>
        this.habitaciones.update((lista) => lista.map((x) => (x.id === h.id ? actualizada : x))),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected eliminar(h: Habitacion): void {
    if (!confirm(`¿Eliminar "${h.titulo}"? Esta acción no se puede deshacer.`)) return;
    this.error.set(null);
    this.servicio.eliminar(h.id).subscribe({
      next: () => this.habitaciones.update((lista) => lista.filter((x) => x.id !== h.id)),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }
}