import { Component, OnInit, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { Habitacion } from '../../../domain/models';
import { FiltrosBusqueda, HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { SeleccionUbicacion, SelectorUbicacion } from '../../shared/components/selector-ubicacion';
import { TarjetaHabitacion } from '../../shared/components/tarjeta-habitacion';

@Component({
  selector: 'app-buscar',
  imports: [SelectorUbicacion, TarjetaHabitacion],
  template: `
    <section class="portada">
      <h1>Encuentra una habitación en alquiler</h1>
      <p>Elige la región, la provincia y el distrito para ver los alquileres disponibles.</p>
      <form class="filtros" (submit)="$event.preventDefault(); buscar()">
        <app-selector-ubicacion (cambio)="cambiarFiltros($event)" />
        <button type="submit" class="boton">Buscar</button>
      </form>
    </section>

    @if (error()) {
      <p class="alerta error">{{ error() }}</p>
    } @else if (cargando()) {
      <p class="estado">Buscando…</p>
    } @else if (habitaciones().length === 0) {
      <div class="vacio">
        <h2>No hay habitaciones publicadas {{ lugar() }}</h2>
        <p>Prueba con otro distrito, o elige «Todas» en la región para ver todo el Perú.</p>
      </div>
    } @else {
      <h2>
        {{ habitaciones().length }}
        {{ habitaciones().length === 1 ? 'habitación disponible' : 'habitaciones disponibles' }} {{ lugar() }}
      </h2>
      <div class="grilla">
        @for (h of habitaciones(); track h.id) {
          <app-tarjeta-habitacion [habitacion]="h" />
        }
      </div>
    }
  `,
})
export class Buscar implements OnInit {
  private readonly servicio = inject(HabitacionesUseCases);

  protected readonly habitaciones = signal<Habitacion[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly lugar = signal('en todo el Perú');
  private filtros: FiltrosBusqueda = {};
  private busqueda?: Subscription;

  ngOnInit(): void {
    this.buscar();
  }

  protected cambiarFiltros(s: SeleccionUbicacion): void {
    this.filtros = {
      region: s.region?.nombre,
      provincia: s.provincia?.nombre,
      distrito: s.distrito?.nombre,
    };
    const nombre = s.distrito?.nombre ?? s.provincia?.nombre ?? s.region?.nombre;
    this.lugar.set(nombre ? `en ${nombre}` : 'en todo el Perú');
    this.buscar();
  }

  protected buscar(): void {
    this.cargando.set(true);
    this.error.set(null);
    // Cancela la búsqueda anterior para que una respuesta lenta no pise a la nueva.
    this.busqueda?.unsubscribe();
    this.busqueda = this.servicio.buscar(this.filtros).subscribe({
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
}