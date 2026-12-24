import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminUseCases } from '../../../application/use-cases/admin.use-cases';
import { Habitacion, TIPOS, Usuario } from '../../../domain/models';
import { mensajeDeError } from '../../shared/errores';

/** Quita tildes y mayúsculas para que la búsqueda sea más tolerante. */
const simple = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-admin',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <h1>Administración</h1>
    <div class="pestanas">
      <button type="button" [class.activa]="vista() === 'anuncios'" (click)="vista.set('anuncios')">
        Anuncios ({{ anuncios().length }})
      </button>
      <button type="button" [class.activa]="vista() === 'usuarios'" (click)="vista.set('usuarios')">
        Usuarios ({{ usuarios().length }})
      </button>
    </div>

    <label class="buscador">
      {{ vista() === 'anuncios' ? 'Buscar por título, propietario o lugar' : 'Buscar por nombre o correo' }}
      <input type="search" [value]="texto()" (input)="texto.set($any($event.target).value)" />
    </label>

    @if (error()) {
      <p class="alerta error">{{ error() }}</p>
    }
    @if (cargando()) {
      <p class="estado">Cargando…</p>
    } @else if (vista() === 'anuncios') {
      <div class="tabla">
        <table>
          <thead>
            <tr><th>Anuncio</th><th>Propietario</th><th>Precio</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            @for (h of anunciosVisibles(); track h.id) {
              <tr>
                <td>
                  <strong>{{ h.titulo }}</strong><br />
                  <span class="ubicacion">
                    {{ tipos[h.tipo] }} en {{ h.distrito.nombre }}, {{ h.distrito.provincia.region.nombre }}
                  </span>
                </td>
                <td>{{ h.propietario.nombre }}</td>
                <td>{{ h.precioMensual | currency: 'PEN' : 'S/' }}</td>
                <td>
                  <span class="etiqueta" [class.publicada]="h.publicada" [class.suspendida]="h.suspendida">
                    {{ h.suspendida ? 'Suspendido' : h.publicada ? 'Publicado' : 'Borrador' }}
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
              <tr><td colspan="5" class="estado">No hay anuncios que mostrar.</td></tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div class="tabla">
        <table>
          <thead>
            <tr><th>Usuario</th><th>Teléfono</th><th>Registro</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            @for (u of usuariosVisibles(); track u.id) {
              <tr>
                <td><strong>{{ u.nombre }}</strong><br /><span class="ubicacion">{{ u.correo }}</span></td>
                <td>{{ u.telefono || 'Sin teléfono' }}</td>
                <td>{{ u.fechaRegistro | date: 'mediumDate' }}</td>
                <td>
                  <span class="etiqueta" [class.publicada]="!u.bloqueado" [class.suspendida]="u.bloqueado">
                    {{ u.bloqueado ? 'Bloqueado' : 'Activo' }}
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
  `,
})
export class Admin implements OnInit {
  private readonly servicio = inject(AdminUseCases);

  protected readonly tipos = TIPOS;
  protected readonly vista = signal<'anuncios' | 'usuarios'>('anuncios');
  protected readonly texto = signal('');
  protected readonly anuncios = signal<Habitacion[]>([]);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly anunciosVisibles = computed(() =>
    this.anuncios().filter((h) =>
      this.coincide(h.titulo, h.propietario.nombre, h.distrito.nombre, h.distrito.provincia.region.nombre),
    ),
  );
  protected readonly usuariosVisibles = computed(() =>
    this.usuarios().filter((u) => this.coincide(u.nombre, u.correo)),
  );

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

  private coincide(...campos: string[]): boolean {
    return simple(campos.join(' ')).includes(simple(this.texto().trim()));
  }

  private fallo(e: unknown): void {
    this.error.set(mensajeDeError(e));
    this.cargando.set(false);
  }
}