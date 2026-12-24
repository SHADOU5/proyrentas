import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminUseCases } from '../../../application/use-cases/admin.use-cases';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { Habitacion, TIPOS, TipoAlquiler, Usuario } from '../../../domain/models';
import { mensajeDeError } from '../../shared/errores';
import { SIN_FOTO, usarSinFoto } from '../../shared/components/tarjeta-habitacion';

type Vista = 'resumen' | 'anuncios' | 'usuarios';

const MESES_GRAFICO = 6;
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
  selector: 'app-admin',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <svg class="iconos" aria-hidden="true">
      <symbol id="i-resumen" viewBox="0 0 24 24"><path d="M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z" /></symbol>
      <symbol id="i-anuncios" viewBox="0 0 24 24"><path d="M4 20V6l7-3v17M11 9h9v11H4M7 9h1M7 13h1M14.5 13h2M14.5 16.5h2" /></symbol>
      <symbol id="i-usuarios" viewBox="0 0 24 24"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2.1.8 3.5 2.8 3.5 5.5" /></symbol>
      <symbol id="i-lugar" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" /></symbol>
      <symbol id="i-precio" viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01" /></symbol>
      <symbol id="i-pausa" viewBox="0 0 24 24"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.7 5.7l12.6 12.6" /></symbol>
    </svg>

    <aside class="lateral">
      <a class="marca-panel" routerLink="/"><img src="rentas-logo.png" alt="" width="40" height="40" /> Rentas</a>
      <nav aria-label="Administración">
        <button type="button" [class.activo]="vista() === 'resumen'" (click)="abrir('resumen')">
          <svg><use href="#i-resumen" /></svg> Resumen
        </button>
        <button type="button" [class.activo]="vista() === 'anuncios'" (click)="abrir('anuncios')">
          <svg><use href="#i-anuncios" /></svg> Anuncios
        </button>
        <button type="button" [class.activo]="vista() === 'usuarios'" (click)="abrir('usuarios')">
          <svg><use href="#i-usuarios" /></svg> Usuarios
        </button>
        <a routerLink="/ubicaciones"><svg><use href="#i-lugar" /></svg> Ubicaciones</a>
        <a routerLink="/"><svg viewBox="0 0 24 24"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.5 4.5" /></svg> Ver la página</a>
      </nav>
    </aside>

    <section class="tablero">
    <h1>{{ titulos[vista()] }}</h1>

    @if (error()) {
      <p class="alerta error">{{ error() }}</p>
    }
    @if (cargando()) {
      <p class="estado">Cargando…</p>
    } @else if (vista() === 'resumen') {
      <div class="cifras">
        <article class="cifra destacada">
          <svg><use href="#i-anuncios" /></svg>
          <h2>Anuncios publicados</h2>
          <strong>{{ publicados().length }}</strong>
          <small>de {{ anuncios().length }} en total</small>
        </article>
        <article class="cifra">
          <svg><use href="#i-usuarios" /></svg>
          <h2>Propietarios</h2>
          <strong>{{ propietarios().length }}</strong>
          <small>{{ nuevosDelMes() }} se registraron este mes</small>
        </article>
        <article class="cifra">
          <svg><use href="#i-precio" /></svg>
          <h2>Precio promedio</h2>
          <strong>{{ publicados().length ? (precioPromedio() | currency: 'PEN' : 'S/' : '1.0-0') : 'Sin datos' }}</strong>
          <small>al mes, en anuncios publicados</small>
        </article>
        <article class="cifra">
          <svg><use href="#i-pausa" /></svg>
          <h2>Suspendidos</h2>
          <strong>{{ suspendidos() }}</strong>
          <small>{{ bloqueados() }} {{ bloqueados() === 1 ? 'cuenta bloqueada' : 'cuentas bloqueadas' }}</small>
        </article>
      </div>

      <div class="graficos">
        <article class="cuadro">
          <h2>Actividad de los últimos {{ meses().length }} meses</h2>
          <ul class="leyenda">
            <li><i style="background: #008a70"></i> Anuncios creados</li>
            <li><i style="background: #d99a00"></i> Propietarios registrados</li>
          </ul>
          <div class="barras">
            @for (marca of marcas(); track marca) {
              <span class="guia" [style.bottom.%]="(marca / tope()) * 100"><b>{{ marca }}</b></span>
            }
            @for (mes of meses(); track mes.clave) {
              <div class="mes" tabindex="0">
                <span class="barra-dato" [style.height.%]="(mes.anuncios / tope()) * 100" style="background: #008a70"></span>
                <span class="barra-dato" [style.height.%]="(mes.usuarios / tope()) * 100" style="background: #d99a00"></span>
                <span class="nombre-mes">{{ mes.fecha | date: 'MMM' }}</span>
                <span class="globo">
                  <b>{{ mes.fecha | date: 'MMMM y' }}</b>
                  Anuncios: {{ mes.anuncios }}<br />Propietarios: {{ mes.usuarios }}
                </span>
              </div>
            }
          </div>
        </article>

        <article class="cuadro">
          <h2>Anuncios por tipo</h2>
          <div class="dona">
            <svg viewBox="0 0 120 120" role="img" aria-label="Distribución de anuncios por tipo">
              <circle cx="60" cy="60" r="46" stroke="#e3e9e6" />
              @for (p of porTipo(); track p.tipo) {
                @if (p.cantidad) {
                  <circle cx="60" cy="60" r="46" pathLength="100" [attr.stroke]="p.color"
                    [attr.stroke-dasharray]="p.largo + ' ' + (100 - p.largo)" [attr.stroke-dashoffset]="-p.inicio">
                    <title>{{ p.nombre }}: {{ p.cantidad }}</title>
                  </circle>
                }
              }
            </svg>
            <p><strong>{{ anuncios().length }}</strong> {{ anuncios().length === 1 ? 'anuncio' : 'anuncios' }}</p>
          </div>
          <ul class="leyenda en-lista">
            @for (p of porTipo(); track p.tipo) {
              <li><i [style.background]="p.color"></i> {{ p.nombre }} <b>{{ p.cantidad }}</b></li>
            }
          </ul>
        </article>
      </div>

      <article class="cuadro">
        <div class="encabezado">
          <h2>Últimos anuncios</h2>
          <button type="button" class="boton chico secundario" (click)="abrir('anuncios')">Ver todos</button>
        </div>
        <ul class="recientes">
          @for (h of anuncios().slice(0, 5); track h.id) {
            <li>
              <img [src]="alquileres.fotosDe(h)[0] || sinFoto" alt="" (error)="usarSinFoto($event)" />
              <div>
                <strong>{{ h.titulo }}</strong>
                <span class="ubicacion">{{ h.propietario.nombre }}, {{ h.fechaCreacion | date: 'mediumDate' }}</span>
              </div>
              <span class="monto">{{ h.precioMensual | currency: 'PEN' : 'S/' }}</span>
              <span class="etiqueta" [class.publicada]="h.publicada && !h.suspendida && !duenoBloqueado(h)" [class.suspendida]="h.suspendida || duenoBloqueado(h)">
                {{ estadoDe(h) }}
              </span>
            </li>
          } @empty {
            <li class="estado">Todavía no hay anuncios.</li>
          }
        </ul>
      </article>
    } @else {
      <div class="herramientas">
        <label>
          {{ vista() === 'anuncios' ? 'Buscar por título, propietario o lugar' : 'Buscar por nombre o correo' }}
          <input type="search" [value]="texto()" (input)="filtrar($any($event.target).value, estado())" />
        </label>
        <label>
          Estado
          <select [value]="estado()" (change)="filtrar(texto(), $any($event.target).value)">
            <option value="">Todos</option>
            @for (e of estados[vista()]; track e) {
              <option [value]="e">{{ e }}</option>
            }
          </select>
        </label>
        <label>
          Filas por página
          <select (change)="porPagina.set(+$any($event.target).value); pagina.set(1)">
            @for (n of [10, 25, 50]; track n) {
              <option [value]="n" [selected]="n === porPagina()">{{ n }}</option>
            }
          </select>
        </label>
      </div>

      @if (vista() === 'anuncios') {
      <div class="tabla">
        <table>
          <thead>
            <tr>
              @for (c of columnas[vista()]; track c.campo) {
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
            @for (h of anunciosPagina(); track h.id) {
              <tr>
                <td>
                  <strong>{{ h.titulo }}</strong><br />
                  <span class="ubicacion">
                    {{ tipos[h.tipo] }} en {{ h.distrito.nombre }}, {{ h.distrito.provincia.region.nombre }}
                  </span>
                </td>
                <td>{{ h.propietario.nombre }}</td>
                <td>{{ h.precioMensual | currency: 'PEN' : 'S/' }}</td>
                <td class="corto">{{ h.fechaCreacion | date: 'mediumDate' }}</td>
                <td>
                  <span class="etiqueta" [class.publicada]="h.publicada && !h.suspendida && !duenoBloqueado(h)" [class.suspendida]="h.suspendida || duenoBloqueado(h)">
                    {{ estadoDe(h) }}
                  </span>
                </td>
                <td>
                  <div class="acciones">
                    <button type="button" class="boton chico" (click)="suspender(h)">
                      {{ h.suspendida ? 'Permitir' : 'Suspender' }}
                    </button>
                    <a class="boton chico secundario" [routerLink]="['/mis-habitaciones', h.id, 'editar']">Editar</a>
                    <button type="button" class="boton chico peligro" (click)="eliminar(h)">Eliminar</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="estado">No hay anuncios que mostrar.</td></tr>
            }
          </tbody>
        </table>
      </div>
      } @else {
      <div class="tabla">
        <table>
          <thead>
            <tr>
              @for (c of columnas[vista()]; track c.campo) {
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
            @for (u of usuariosPagina(); track u.id) {
              <tr>
                <td><strong>{{ u.nombre }}</strong><br /><span class="ubicacion">{{ u.correo }}</span></td>
                <td>{{ u.telefono || 'Sin teléfono' }}</td>
                <td class="corto">{{ u.fechaRegistro | date: 'mediumDate' }}</td>
                <td>
                  <span class="etiqueta" [class.publicada]="!u.bloqueado" [class.suspendida]="u.bloqueado">
                    {{ estadoDe(u) }}
                  </span>
                </td>
                <td>
                  @if (u.rol === 'ADMIN') {
                    Administrador
                  } @else {
                    <button type="button" class="boton chico" [class.secundario]="u.bloqueado" (click)="bloquear(u)">
                      {{ u.bloqueado ? 'Desbloquear' : 'Bloquear' }}
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="estado">No hay usuarios que mostrar.</td></tr>
            }
          </tbody>
        </table>
      </div>
      }

      <div class="paginador">
        <span>
          {{ total() ? 'Mostrando ' + (inicio() + 1) + ' a ' + fin() + ' de ' + total() : 'Sin resultados' }}
        </span>
        <button type="button" class="boton chico secundario" [disabled]="actual() === 1" (click)="pagina.set(actual() - 1)">
          Anterior
        </button>
        <span>Página {{ actual() }} de {{ paginas() }}</span>
        <button type="button" class="boton chico secundario" [disabled]="actual() === paginas()" (click)="pagina.set(actual() + 1)">
          Siguiente
        </button>
      </div>
    }
    </section>
  `,
})
export class Admin implements OnInit {
  private readonly servicio = inject(AdminUseCases);
  protected readonly alquileres = inject(HabitacionesUseCases);

  protected readonly tipos = TIPOS;
  protected readonly sinFoto = SIN_FOTO;
  protected readonly usarSinFoto = usarSinFoto;
  protected readonly titulos: Record<Vista, string> = { resumen: 'Resumen', anuncios: 'Anuncios', usuarios: 'Usuarios' };
  protected readonly vista = signal<Vista>('resumen');
  protected readonly texto = signal('');
  protected readonly anuncios = signal<Habitacion[]>([]);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  // ---------- Tabla: buscar, filtrar, ordenar y paginar ----------
  protected readonly estados: Record<Vista, string[]> = {
    resumen: [],
    anuncios: ['Publicado', 'Borrador', 'Suspendido', 'Propietario bloqueado'],
    usuarios: ['Activo', 'Bloqueado'],
  };
  protected readonly columnas: Record<Vista, { campo: string; nombre: string }[]> = {
    resumen: [],
    anuncios: [
      { campo: 'titulo', nombre: 'Anuncio' },
      { campo: 'propietario', nombre: 'Propietario' },
      { campo: 'precio', nombre: 'Precio' },
      { campo: 'fecha', nombre: 'Fecha' },
      { campo: 'estado', nombre: 'Estado' },
    ],
    usuarios: [
      { campo: 'nombre', nombre: 'Usuario' },
      { campo: 'telefono', nombre: 'Teléfono' },
      { campo: 'fecha', nombre: 'Registro' },
      { campo: 'estado', nombre: 'Estado' },
    ],
  };
  protected readonly estado = signal('');
  protected readonly orden = signal({ campo: 'fecha', asc: false });
  protected readonly pagina = signal(1);
  protected readonly porPagina = signal(10);

  private readonly anunciosFiltrados = computed(() =>
    this.ordenados(
      this.anuncios().filter((h) =>
        this.coincide(this.estadoDe(h), h.titulo, h.propietario.nombre, h.distrito.nombre, h.distrito.provincia.region.nombre),
      ),
      (h) => ({
        titulo: h.titulo, propietario: h.propietario.nombre, precio: h.precioMensual, fecha: h.fechaCreacion, estado: this.estadoDe(h),
      }),
    ),
  );
  private readonly usuariosFiltrados = computed(() =>
    this.ordenados(
      this.usuarios().filter((u) => this.coincide(this.estadoDe(u), u.nombre, u.correo)),
      (u) => ({ nombre: u.nombre, telefono: u.telefono ?? '', fecha: u.fechaRegistro, estado: this.estadoDe(u) }),
    ),
  );
  protected readonly total = computed(() =>
    this.vista() === 'anuncios' ? this.anunciosFiltrados().length : this.usuariosFiltrados().length,
  );
  protected readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / this.porPagina())));
  /** Página que se muestra: baja sola si al eliminar o filtrar quedan menos páginas. */
  protected readonly actual = computed(() => Math.min(this.pagina(), this.paginas()));
  protected readonly inicio = computed(() => (this.actual() - 1) * this.porPagina());
  protected readonly fin = computed(() => Math.min(this.inicio() + this.porPagina(), this.total()));
  protected readonly anunciosPagina = computed(() => this.anunciosFiltrados().slice(this.inicio(), this.fin()));
  protected readonly usuariosPagina = computed(() => this.usuariosFiltrados().slice(this.inicio(), this.fin()));

  // ---------- Cifras del resumen ----------
  protected readonly publicados = computed(() => this.anuncios().filter((h) => h.publicada && !h.suspendida && !this.duenoBloqueado(h)));
  protected readonly suspendidos = computed(() => this.anuncios().filter((h) => h.suspendida).length);
  protected readonly propietarios = computed(() => this.usuarios().filter((u) => u.rol !== 'ADMIN'));
  protected readonly bloqueados = computed(() => this.usuarios().filter((u) => u.bloqueado).length);
  protected readonly precioPromedio = computed(() => {
    const lista = this.publicados();
    return lista.reduce((suma, h) => suma + h.precioMensual, 0) / (lista.length || 1);
  });
  protected readonly nuevosDelMes = computed(() => this.meses()[MESES_GRAFICO - 1].usuarios);

  /** Cuántos anuncios y propietarios hubo en cada uno de los últimos meses. */
  protected readonly meses = computed(() => {
    const hoy = new Date();
    return Array.from({ length: MESES_GRAFICO }, (_, i) => {
      const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - (MESES_GRAFICO - 1 - i), 1);
      const clave = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
      return {
        clave,
        fecha,
        anuncios: this.anuncios().filter((h) => h.fechaCreacion.startsWith(clave)).length,
        usuarios: this.propietarios().filter((u) => u.fechaRegistro.startsWith(clave)).length,
      };
    });
  });
  /** Líneas de referencia del gráfico: números enteros y redondos que cubren el mes más alto. */
  protected readonly marcas = computed(() => {
    const mayor = Math.max(4, ...this.meses().flatMap((m) => [m.anuncios, m.usuarios]));
    const base = 10 ** Math.floor(Math.log10(mayor / 4));
    const paso = [1, 2, 5, 10].map((n) => n * base).find((n) => n * 4 >= mayor)!;
    return [0, 1, 2, 3, 4].map((n) => n * paso);
  });
  protected readonly tope = computed(() => this.marcas()[4]);

  protected readonly porTipo = computed(() => {
    const total = this.anuncios().length || 1;
    let inicio = 0;
    return (Object.keys(TIPOS) as TipoAlquiler[]).map((tipo) => {
      const cantidad = this.anuncios().filter((h) => h.tipo === tipo).length;
      const parte = (cantidad / total) * 100;
      // Deja una separación pequeña entre porciones, salvo que haya una sola.
      const dato = { tipo, nombre: TIPOS[tipo], color: COLOR_TIPO[tipo], cantidad, inicio, largo: parte === 100 ? 100 : Math.max(parte - 0.8, 0) };
      inicio += parte;
      return dato;
    });
  });

  ngOnInit(): void {
    this.servicio.anuncios().subscribe({
      next: (lista) => {
        this.anuncios.set(lista);
        this.cargando.set(false);
      },
      error: (e) => this.fallo(e),
    });
    this.servicio.usuarios().subscribe({
      next: (lista) => this.usuarios.set(lista),
      error: (e) => this.fallo(e),
    });
  }

  protected abrir(vista: Vista): void {
    this.filtrar('', '');
    this.orden.set({ campo: 'fecha', asc: false });
    this.vista.set(vista);
  }

  protected filtrar(texto: string, estado: string): void {
    this.texto.set(texto);
    this.estado.set(estado);
    this.pagina.set(1);
  }

  /** Al presionar la misma columna otra vez, se invierte el orden. */
  protected ordenar(campo: string): void {
    this.orden.update((o) => ({ campo, asc: o.campo === campo ? !o.asc : true }));
    this.pagina.set(1);
  }

  /** El backend no envia este dato en cada anuncio, asi que se busca en la lista de usuarios. */
  protected duenoBloqueado(h: Habitacion): boolean {
    return this.usuarios().some((u) => u.id === h.propietario.id && u.bloqueado);
  }

  protected estadoDe(x: Habitacion | Usuario): string {
    if ('bloqueado' in x) return x.bloqueado ? 'Bloqueado' : 'Activo';
    if (this.duenoBloqueado(x)) return 'Propietario bloqueado';
    return x.suspendida ? 'Suspendido' : x.publicada ? 'Publicado' : 'Borrador';
  }

  protected suspender(h: Habitacion): void {
    if (!h.suspendida && !confirm(`¿Suspender "${h.titulo}"? Dejará de verse en la búsqueda.`)) return;
    this.error.set(null);
    this.servicio.suspender(h.id, !h.suspendida).subscribe({
      next: (nueva) => this.anuncios.update((lista) => lista.map((x) => (x.id === h.id ? nueva : x))),
      error: (e) => this.fallo(e),
    });
  }

  protected eliminar(h: Habitacion): void {
    if (!confirm(`¿Eliminar "${h.titulo}" de ${h.propietario.nombre}? No se puede deshacer.`)) return;
    this.error.set(null);
    this.servicio.eliminarAnuncio(h.id).subscribe({
      next: () => this.anuncios.update((lista) => lista.filter((x) => x.id !== h.id)),
      error: (e) => this.fallo(e),
    });
  }

  protected bloquear(u: Usuario): void {
    if (!u.bloqueado && !confirm(`¿Bloquear a ${u.nombre}? No podrá entrar y sus anuncios se ocultarán.`)) return;
    this.error.set(null);
    this.servicio.bloquear(u.id, !u.bloqueado).subscribe({
      next: (nuevo) => this.usuarios.update((lista) => lista.map((x) => (x.id === u.id ? nuevo : x))),
      error: (e) => this.fallo(e),
    });
  }

  private coincide(estado: string, ...campos: string[]): boolean {
    if (this.estado() && this.estado() !== estado) return false;
    return simple(campos.join(' ')).includes(simple(this.texto().trim()));
  }

  private ordenados<T>(lista: T[], valores: (x: T) => Record<string, string | number>): T[] {
    const { campo, asc } = this.orden();
    const signo = asc ? 1 : -1;
    return lista.sort((x, y) => {
      const a = valores(x)[campo];
      const b = valores(y)[campo];
      return signo * (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'es'));
    });
  }

  private fallo(e: unknown): void {
    this.error.set(mensajeDeError(e));
    this.cargando.set(false);
  }
}