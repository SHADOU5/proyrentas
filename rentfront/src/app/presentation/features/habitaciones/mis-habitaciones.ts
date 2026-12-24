import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Habitacion, TIPOS, TipoAlquiler } from '../../../domain/models';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { SIN_FOTO, usarSinFoto } from '../../shared/components/tarjeta-habitacion';

const FILAS = 10;
const COLOR_TIPO: Record<TipoAlquiler, string> = {
  CUARTO: '#008a70',
  DEPARTAMENTO: '#d99a00',
  MINIDEPARTAMENTO: '#3f6fc4',
  CASA: '#c4532f',
};

/** Quita tildes y mayúsculas para que la búsqueda sea más tolerante. */
const simple = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-mis-habitaciones',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <svg class="iconos" aria-hidden="true">
      <symbol id="p-panel" viewBox="0 0 24 24"><path d="M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z" /></symbol>
      <symbol id="p-nuevo" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></symbol>
      <symbol id="p-perfil" viewBox="0 0 24 24"><path d="M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" /></symbol>
      <symbol id="p-buscar" viewBox="0 0 24 24"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.5 4.5" /></symbol>
      <symbol id="p-anuncios" viewBox="0 0 24 24"><path d="M4 20V6l7-3v17M11 9h9v11H4M7 9h1M7 13h1M14.5 13h2M14.5 16.5h2" /></symbol>
      <symbol id="p-ingreso" viewBox="0 0 24 24"><path d="M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 10h.01M18 15h.01" /></symbol>
      <symbol id="p-precio" viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01" /></symbol>
      <symbol id="p-mejorar" viewBox="0 0 24 24"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 8v5M12 16.2h.01" /></symbol>
    </svg>

    <aside class="lateral">
      <a class="marca-panel" routerLink="/"><img src="rentas-logo.png" alt="" width="40" height="40" /> Rentas</a>
      <nav aria-label="Panel del propietario">
        <a routerLink="/mis-habitaciones" class="activo" aria-current="page"><svg><use href="#p-panel" /></svg> Mi panel</a>
        <a routerLink="/mis-habitaciones/nueva"><svg><use href="#p-nuevo" /></svg> Subir alquiler</a>
        <a routerLink="/perfil"><svg><use href="#p-perfil" /></svg> Mis datos</a>
        <a routerLink="/"><svg><use href="#p-buscar" /></svg> Ver la página</a>
      </nav>
    </aside>

    <section class="tablero">
      <div class="encabezado">
        <h1>{{ saludo() }}</h1>
        <a class="boton" routerLink="/mis-habitaciones/nueva">+ Nuevo alquiler</a>
      </div>

      @if (error()) {
        <p class="alerta error">{{ error() }}</p>
      }
      @if (cargando()) {
        <p class="estado">Cargando…</p>
      } @else if (habitaciones().length === 0) {
        <div class="vacio">
          <h2>Todavía no has subido ningún alquiler</h2>
          <p>Presiona "+ Nuevo alquiler", agrega fotos y publícalo para que lo vean.</p>
        </div>
      } @else {
        <div class="cifras">
          <article class="cifra destacada">
            <svg><use href="#p-anuncios" /></svg>
            <h2>Publicados</h2>
            <strong>{{ publicados().length }}</strong>
            <small>de {{ habitaciones().length }} en total</small>
          </article>
          <article class="cifra">
            <svg><use href="#p-ingreso" /></svg>
            <h2>Ingreso posible</h2>
            <strong>{{ ingreso() | currency: 'PEN' : 'S/' : '1.0-0' }}</strong>
            <small>al mes, si alquilas todo lo publicado</small>
          </article>
          <article class="cifra">
            <svg><use href="#p-precio" /></svg>
            <h2>Precio promedio</h2>
            <strong>{{ publicados().length ? (ingreso() / publicados().length | currency: 'PEN' : 'S/' : '1.0-0') : 'Sin datos' }}</strong>
            <small>al mes, en lo publicado</small>
          </article>
          <article class="cifra">
            <svg><use href="#p-mejorar" /></svg>
            <h2>Por mejorar</h2>
            <strong>{{ pendientes().length }}</strong>
            <small>{{ pendientes().length ? 'revisa los consejos al final' : 'todo está al día' }}</small>
          </article>
        </div>

        <h2 class="titulo-tabla">Mis alquileres</h2>
        <div class="herramientas">
          <label>
            Buscar por título o lugar
            <input type="search" [value]="texto()" (input)="texto.set($any($event.target).value); pagina.set(1)" />
          </label>
          <label>
            Estado
            <select (change)="estado.set($any($event.target).value); pagina.set(1)">
              <option value="">Todos</option>
              <option>Publicado</option>
              <option>Borrador</option>
              <option>Suspendido</option>
            </select>
          </label>
        </div>
        <div class="tabla">
          <table>
            <thead>
              <tr>
                @for (c of columnas; track c.campo) {
                  <th [attr.aria-sort]="orden().campo !== c.campo ? null : orden().asc ? 'ascending' : 'descending'">
                    <button type="button" (click)="ordenar(c.campo)">
                      {{ c.nombre }}
                      <span aria-hidden="true">{{ orden().campo !== c.campo ? '↕' : orden().asc ? '↑' : '↓' }}</span>
                    </button>
                  </th>
                }
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (h of filas(); track h.id) {
                <tr>
                  <td>
                    <div class="con-foto">
                      <img [src]="servicio.fotosDe(h)[0] || sinFoto" alt="" (error)="usarSinFoto($event)" />
                      <div>
                        <a [routerLink]="h.publicada ? ['/habitaciones', h.id] : ['/mis-habitaciones', h.id, 'editar']">{{ h.titulo }}</a>
                        <span class="ubicacion">
                          {{ tipos[h.tipo] }} en {{ h.distrito.nombre }}, {{ h.distrito.provincia.region.nombre }}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td class="corto">{{ h.precioMensual | currency: 'PEN' : 'S/' }}</td>
                  <td class="corto">{{ h.fechaCreacion | date: 'mediumDate' }}</td>
                  <td>
                    <span class="etiqueta" [class.publicada]="h.publicada" [class.suspendida]="h.suspendida">
                      {{ estadoDe(h) }}
                    </span>
                  </td>
                  <td>
                    <div class="acciones">
                      @if (!h.suspendida) {
                        <button type="button" class="boton chico" (click)="alternar(h)">{{ h.publicada ? 'Retirar' : 'Publicar' }}</button>
                      }
                      <a class="boton chico secundario" [routerLink]="['/mis-habitaciones', h.id, 'editar']">Editar</a>
                      <button type="button" class="boton chico peligro" (click)="eliminar(h)">Eliminar</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="estado">Ningún alquiler coincide con la búsqueda.</td></tr>
              }
            </tbody>
          </table>
        </div>
        @if (paginas() > 1) {
          <div class="paginador">
            <span>{{ filtradas().length }} alquileres</span>
            <button type="button" class="boton chico secundario" [disabled]="actual() === 1" (click)="pagina.set(actual() - 1)">Anterior</button>
            <span>Página {{ actual() }} de {{ paginas() }}</span>
            <button type="button" class="boton chico secundario" [disabled]="actual() === paginas()" (click)="pagina.set(actual() + 1)">Siguiente</button>
          </div>
        }

        <div class="graficos con-aire">
          <article class="cuadro">
            <h2>Tus alquileres más caros</h2>
            <ul class="precios">
              @for (h of masCaros(); track h.id) {
                <li>
                  <span class="nombre-precio">{{ h.titulo }}</span>
                  <b>{{ h.precioMensual | currency: 'PEN' : 'S/' : '1.0-2' }}</b>
                  <span class="riel"><i [style.width.%]="(h.precioMensual / masCaros()[0].precioMensual) * 100"></i></span>
                </li>
              }
            </ul>
          </article>

          <article class="cuadro">
            <h2>Por tipo</h2>
            <div class="dona">
              <svg viewBox="0 0 120 120" role="img" aria-label="Tus alquileres por tipo">
                <circle cx="60" cy="60" r="46" stroke="#e3e9e6" />
                @for (p of porTipo(); track p.tipo) {
                  <circle cx="60" cy="60" r="46" pathLength="100" [attr.stroke]="p.color"
                    [attr.stroke-dasharray]="p.largo + ' ' + (100 - p.largo)" [attr.stroke-dashoffset]="-p.inicio">
                    <title>{{ p.nombre }}: {{ p.cantidad }}</title>
                  </circle>
                }
              </svg>
              <p><strong>{{ habitaciones().length }}</strong> {{ habitaciones().length === 1 ? 'alquiler' : 'alquileres' }}</p>
            </div>
            <ul class="leyenda en-lista">
              @for (p of porTipo(); track p.tipo) {
                <li><i [style.background]="p.color"></i> {{ p.nombre }} <b>{{ p.cantidad }}</b></li>
              }
            </ul>
          </article>
        </div>

        @if (pendientes().length) {
          <article class="cuadro">
            <h2>Por mejorar</h2>
            <ul class="pendientes">
              @for (p of pendientes(); track p.h.id) {
                <li>
                  <div><strong>{{ p.h.titulo }}</strong><span class="ubicacion">{{ p.consejo }}</span></div>
                  <a class="boton chico secundario" [routerLink]="['/mis-habitaciones', p.h.id, 'editar']">Revisar</a>
                </li>
              }
            </ul>
          </article>
        }
      }
    </section>
  `,
})
export class MisHabitaciones implements OnInit {
  protected readonly servicio = inject(HabitacionesUseCases);
  private readonly auth = inject(AuthUseCases);

  protected readonly tipos = TIPOS;
  protected readonly sinFoto = SIN_FOTO;
  protected readonly usarSinFoto = usarSinFoto;
  protected readonly columnas = [
    { campo: 'titulo', nombre: 'Alquiler' },
    { campo: 'precio', nombre: 'Precio' },
    { campo: 'fecha', nombre: 'Fecha' },
    { campo: 'estado', nombre: 'Estado' },
  ];

  protected readonly habitaciones = signal<Habitacion[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly saludo = computed(() => {
    const nombre = this.auth.usuario()?.nombre.trim().split(' ')[0];
    return nombre ? `Hola, ${nombre}` : 'Mi panel';
  });

  // ---------- Cifras y gráficos ----------
  protected readonly publicados = computed(() => this.habitaciones().filter((h) => h.publicada));
  protected readonly ingreso = computed(() => this.publicados().reduce((suma, h) => suma + h.precioMensual, 0));
  protected readonly masCaros = computed(() =>
    [...this.habitaciones()].sort((a, b) => b.precioMensual - a.precioMensual).slice(0, 6),
  );
  protected readonly porTipo = computed(() => {
    const total = this.habitaciones().length || 1;
    let inicio = 0;
    return (Object.keys(TIPOS) as TipoAlquiler[])
      .map((tipo) => ({ tipo, cantidad: this.habitaciones().filter((h) => h.tipo === tipo).length }))
      .filter((p) => p.cantidad > 0)
      .map(({ tipo, cantidad }) => {
        const parte = (cantidad / total) * 100;
        const dato = { tipo, cantidad, nombre: TIPOS[tipo], color: COLOR_TIPO[tipo], inicio, largo: parte === 100 ? 100 : parte - 0.8 };
        inicio += parte;
        return dato;
      });
  });
  protected readonly pendientes = computed(() =>
    this.habitaciones()
      .map((h) => ({ h, consejo: this.consejoPara(h) }))
      .filter((p) => p.consejo),
  );

  // ---------- Tabla: buscar, filtrar, ordenar y paginar ----------
  protected readonly texto = signal('');
  protected readonly estado = signal('');
  protected readonly orden = signal({ campo: 'fecha', asc: false });
  protected readonly pagina = signal(1);
  protected readonly filtradas = computed(() => {
    const buscado = simple(this.texto().trim());
    const { campo, asc } = this.orden();
    return this.habitaciones()
      .filter((h) => !this.estado() || this.estadoDe(h) === this.estado())
      .filter((h) => simple(`${h.titulo} ${h.distrito.nombre} ${h.distrito.provincia.region.nombre}`).includes(buscado))
      .sort((a, b) => (asc ? 1 : -1) * this.comparar(a, b, campo));
  });
  protected readonly paginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / FILAS)));
  protected readonly actual = computed(() => Math.min(this.pagina(), this.paginas()));
  protected readonly filas = computed(() => this.filtradas().slice((this.actual() - 1) * FILAS, this.actual() * FILAS));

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

  /** Al presionar la misma columna otra vez, se invierte el orden. */
  protected ordenar(campo: string): void {
    this.orden.update((o) => ({ campo, asc: o.campo === campo ? !o.asc : true }));
    this.pagina.set(1);
  }

  protected estadoDe(h: Habitacion): string {
    return h.suspendida ? 'Suspendido' : h.publicada ? 'Publicado' : 'Borrador';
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

  /** Lo más importante que le falta a un anuncio, o vacío si está completo. */
  private consejoPara(h: Habitacion): string {
    if (h.suspendida) return 'El administrador suspendió este anuncio. Mientras tanto no puedes publicarlo.';
    if (!this.servicio.fotosDe(h).length) return 'No tiene fotos. Agrega al menos una para que se vea mejor.';
    if (!h.publicada) return 'Está en borrador y nadie más puede verlo. Publícalo cuando esté listo.';
    return '';
  }

  private comparar(a: Habitacion, b: Habitacion, campo: string): number {
    if (campo === 'precio') return a.precioMensual - b.precioMensual;
    if (campo === 'titulo') return a.titulo.localeCompare(b.titulo, 'es');
    if (campo === 'estado') return this.estadoDe(a).localeCompare(this.estadoDe(b), 'es');
    return a.fechaCreacion.localeCompare(b.fechaCreacion);
  }
}