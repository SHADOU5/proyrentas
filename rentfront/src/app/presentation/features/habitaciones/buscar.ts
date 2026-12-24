import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { Habitacion } from '../../../domain/models';
import { FiltrosBusqueda, HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { Favoritos } from '../../shared/favoritos';
import { SeleccionUbicacion, SelectorUbicacion } from '../../shared/components/selector-ubicacion';
import { TarjetaHabitacion } from '../../shared/components/tarjeta-habitacion';

@Component({
  selector: 'app-buscar',
  imports: [SelectorUbicacion, TarjetaHabitacion],
  template: `
    <section class="portada portada-marca">
      <div class="portada-titulo">
        <div>
          <h1>Encuentra tu próximo alquiler</h1>
          <p>Elige la región, provincia y distrito para ver los alquileres disponibles.</p>
        </div>
        <img class="portada-logo" src="rentas-logo.png" alt="" width="88" height="88" />
      </div>
      <form class="filtros" (submit)="$event.preventDefault(); buscar()">
        <app-selector-ubicacion (cambio)="cambiarFiltros($event)" />
        <button type="submit" class="boton">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.5 4.5" /></svg>
          Buscar
        </button>
      </form>
    </section>

    <section class="resultados">
      @if (error()) {
        <p class="alerta error">{{ error() }}</p>
      } @else if (cargando()) {
        <p class="estado">Buscando…</p>
      } @else if (habitaciones().length === 0) {
        <div class="vacio">
          <h2>No hay alquileres publicados {{ lugar() }}</h2>
          <p>Prueba con otro distrito, o elige «Todas» en la región para ver todo el Perú.</p>
        </div>
      } @else {
        <div class="encabezado">
          <h2>
            {{ visibles().length }}
            @if (soloFavoritos()) {
              {{ visibles().length === 1 ? 'favorito' : 'favoritos' }} {{ lugar() }}
            } @else {
              {{ visibles().length === 1 ? 'alquiler disponible' : 'alquileres disponibles' }} {{ lugar() }}
            }
          </h2>
          @if (favoritos.ids().length || soloFavoritos()) {
            <button type="button" class="boton chico secundario" [attr.aria-pressed]="soloFavoritos()" (click)="soloFavoritos.set(!soloFavoritos())">
              {{ soloFavoritos() ? 'Ver todos' : 'Ver mis favoritos' }}
            </button>
          } @else {
            <span class="contador">{{ habitaciones().length }} {{ habitaciones().length === 1 ? 'disponible' : 'disponibles' }}</span>
          }
        </div>
        <div class="grilla">
          @for (h of visibles(); track h.id) {
            <app-tarjeta-habitacion [habitacion]="h" />
          } @empty {
            <p class="estado">Todavía no marcaste favoritos aquí. Presiona el corazón de un alquiler para guardarlo.</p>
          }
        </div>
      }
    </section>
  `,
})
export class Buscar implements OnInit {
  private readonly servicio = inject(HabitacionesUseCases);
  protected readonly favoritos = inject(Favoritos);

  protected readonly habitaciones = signal<Habitacion[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly lugar = signal('en todo el Perú');
  protected readonly soloFavoritos = signal(false);
  protected readonly visibles = computed(() =>
    this.soloFavoritos() ? this.habitaciones().filter((h) => this.favoritos.tiene(h.id)) : this.habitaciones(),
  );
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