import { Component, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { concat, concatMap, switchMap, tap } from 'rxjs';
import { Distrito, HabitacionRequest, TIPOS, TipoAlquiler } from '../../../domain/models';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { AdminUseCases } from '../../../application/use-cases/admin.use-cases';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { reducirFoto } from '../../shared/fotos';
import { SeleccionUbicacion, SelectorUbicacion } from '../../shared/components/selector-ubicacion';
import { PATRON_TELEFONO } from '../auth/registro';

const MAX_FOTOS = 5;

/** Foto elegida en esta computadora que todavía no se ha subido. */
interface FotoNueva {
  archivo: File;
  vista: string;
}

@Component({
  selector: 'app-habitacion-form',
  imports: [ReactiveFormsModule, RouterLink, SelectorUbicacion],
  template: `
    <a [routerLink]="salida()" class="volver">← {{ auth.esAdmin() ? 'Administración' : 'Mis alquileres' }}</a>
    <section class="panel">
      <h1>{{ id() ? 'Editar alquiler' : 'Nuevo alquiler' }}</h1>
      @if (cargando()) {
        <p class="estado">Cargando…</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="guardar()">
          <label>
            ¿Qué alquilas?
            <select formControlName="tipo">
              @for (t of tipos; track t[0]) {
                <option [value]="t[0]">{{ t[1] }}</option>
              }
            </select>
          </label>
          <label>Título <input formControlName="titulo" maxlength="120" placeholder="Ej.: Cuarto con baño propio" /></label>
          <label>Descripción <textarea formControlName="descripcion" rows="5" maxlength="2000"></textarea></label>

          <fieldset>
            <legend>Fotos ({{ total() }} de {{ maximo }})</legend>
            @if (total()) {
              <ul class="fotos-form">
                @for (nombre of fotos(); track nombre) {
                  <li>
                    <img [src]="servicio.urlFoto(nombre)" alt="Foto guardada" />
                    <button type="button" class="boton chico peligro" (click)="quitarGuardada(nombre)">Quitar</button>
                  </li>
                }
                @for (foto of nuevas(); track foto.vista) {
                  <li>
                    <img [src]="foto.vista" alt="Foto nueva" />
                    <button type="button" class="boton chico peligro" (click)="quitarNueva(foto)">Quitar</button>
                  </li>
                }
              </ul>
            }
            @if (total() < maximo) {
              <label class="elegir-fotos">
                Elegir fotos
                <small>JPG, PNG o WebP. La primera será la portada.</small>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple (change)="elegirFotos($event)" />
              </label>
            }
            @if (errorFotos()) {
              <p class="alerta error">{{ errorFotos() }}</p>
            }
          </fieldset>

          <div class="fila">
            <label>Precio mensual (S/) <input type="number" formControlName="precioMensual" min="0.01" step="0.01" /></label>
            <label>Camas (opcional) <input type="number" formControlName="cantidadCamas" min="1" max="20" /></label>
          </div>
          <fieldset>
            <legend>Ubicación</legend>
            <app-selector-ubicacion [inicial]="distritoInicial()" textoVacio="Elegir…" (cambio)="cambiarUbicacion($event)" />
          </fieldset>
          <label>Dirección (opcional) <input formControlName="direccion" maxlength="250" /></label>
          <label>Teléfono de contacto <input formControlName="telefonoContacto" /></label>
          @if (error()) {
            <p class="alerta error">{{ error() }}</p>
          }
          <button class="boton" type="submit" [disabled]="form.invalid || enviando()">
            {{ enviando() ? 'Guardando…' : 'Guardar' }}
          </button>
          @if (!id()) {
            <p class="nota">Se guarda como borrador. Publícalo desde «Mis alquileres».</p>
          }
        </form>
      }
    </section>
  `,
})
export class HabitacionForm implements OnInit, OnDestroy {
  protected readonly servicio = inject(HabitacionesUseCases);
  protected readonly auth = inject(AuthUseCases);
  private readonly admin = inject(AdminUseCases);
  private readonly router = inject(Router);
  protected readonly salida = () => (this.auth.esAdmin() ? '/admin' : '/mis-habitaciones');

  /** Viene de la ruta /mis-habitaciones/:id/editar; vacío al crear. */
  readonly id = input<string>();

  protected readonly tipos = Object.entries(TIPOS);
  protected readonly maximo = MAX_FOTOS;
  protected readonly form = inject(FormBuilder).group({
    tipo: ['CUARTO' as TipoAlquiler, Validators.required],
    titulo: ['', [Validators.required, Validators.maxLength(120)]],
    descripcion: ['', [Validators.required, Validators.maxLength(2000)]],
    precioMensual: [null as number | null, [Validators.required, Validators.min(0.01)]],
    cantidadCamas: [null as number | null, [Validators.min(1), Validators.max(20)]],
    distritoId: [null as number | null, Validators.required],
    direccion: ['', Validators.maxLength(250)],
    telefonoContacto: ['', [Validators.required, Validators.pattern(PATRON_TELEFONO)]],
  });
  protected readonly distritoInicial = signal<Distrito | null>(null);
  protected readonly fotos = signal<string[]>([]);
  protected readonly nuevas = signal<FotoNueva[]>([]);
  protected readonly cargando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errorFotos = signal<string | null>(null);

  private quitadas: string[] = [];
  private urlImagen: string | null = null;
  /** Se conserva para no crear el anuncio dos veces si falla la subida de una foto. */
  private idGuardado: number | null = null;

  ngOnInit(): void {
    const id = Number(this.id());
    if (!id) return;
    this.idGuardado = id;
    this.cargando.set(true);
    // GET /habitaciones/{id} solo devuelve publicadas, así que buscamos en las propias.
    this.auth.cargarPerfil().pipe(
      switchMap(() => (this.auth.esAdmin() ? this.admin.anuncios() : this.servicio.mias())),
    ).subscribe({
      next: (lista) => {
        const h = lista.find((x) => x.id === id);
        if (!h) {
          this.error.set('Alquiler no encontrado');
        } else {
          this.distritoInicial.set(h.distrito);
          this.fotos.set(h.fotos);
          this.urlImagen = h.urlImagen;
          this.form.patchValue({ ...h, distritoId: h.distrito.id });
        }
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.cargando.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.nuevas().forEach((foto) => URL.revokeObjectURL(foto.vista));
  }

  protected total(): number {
    return this.fotos().length + this.nuevas().length;
  }

  protected cambiarUbicacion(s: SeleccionUbicacion): void {
    this.form.controls.distritoId.setValue(s.distrito?.id ?? null);
  }

  protected async elegirFotos(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const archivos = Array.from(campo.files ?? []);
    campo.value = '';
    this.errorFotos.set(null);
    for (const archivo of archivos) {
      if (this.total() >= MAX_FOTOS) {
        this.errorFotos.set(`Solo se permiten ${MAX_FOTOS} fotos. Quita una para agregar otra.`);
        return;
      }
      try {
        const reducida = await reducirFoto(archivo);
        this.nuevas.update((lista) => [...lista, { archivo: reducida, vista: URL.createObjectURL(reducida) }]);
      } catch {
        this.errorFotos.set(`No se pudo leer «${archivo.name}». Usa una foto JPG, PNG o WebP.`);
      }
    }
  }

  protected quitarNueva(foto: FotoNueva): void {
    URL.revokeObjectURL(foto.vista);
    this.nuevas.update((lista) => lista.filter((x) => x !== foto));
  }

  /** La foto guardada se borra del servidor recién al presionar Guardar. */
  protected quitarGuardada(nombre: string): void {
    this.quitadas.push(nombre);
    this.fotos.update((lista) => lista.filter((x) => x !== nombre));
  }

  protected guardar(): void {
    const v = this.form.getRawValue();
    const datos: HabitacionRequest = {
      tipo: v.tipo!,
      titulo: v.titulo!.trim(),
      descripcion: v.descripcion!.trim(),
      precioMensual: v.precioMensual!,
      distritoId: v.distritoId!,
      cantidadCamas: v.cantidadCamas || null,
      direccion: v.direccion?.trim() || null,
      telefonoContacto: v.telefonoContacto!.trim(),
      urlImagen: this.urlImagen,
    };
    const guardado = this.idGuardado
      ? this.servicio.actualizar(this.idGuardado, datos)
      : this.servicio.crear(datos);
    this.enviando.set(true);
    this.error.set(null);
    guardado
      .pipe(
        tap((h) => (this.idGuardado = h.id)),
        concatMap((h) => this.guardarFotos(h.id)),
      )
      .subscribe({
        complete: () => this.router.navigateByUrl(this.salida()),
        error: (e) => {
          this.error.set(mensajeDeError(e));
          this.enviando.set(false);
        },
      });
  }

  /** Primero borra las fotos quitadas y luego sube las nuevas, una por una y en orden. */
  private guardarFotos(id: number) {
    const borrar = this.quitadas.map((nombre) =>
      this.servicio.quitarFoto(id, nombre).pipe(
        tap(() => (this.quitadas = this.quitadas.filter((x) => x !== nombre))),
      ),
    );
    const subir = this.nuevas().map((foto) =>
      this.servicio.subirFoto(id, foto.archivo).pipe(
        tap((h) => {
          this.quitarNueva(foto);
          this.fotos.set(h.fotos);
        }),
      ),
    );
    return concat(...borrar, ...subir);
  }
}