import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Distrito, HabitacionRequest } from '../../../domain/models';
import { HabitacionesUseCases } from '../../../application/use-cases/habitaciones.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { SeleccionUbicacion, SelectorUbicacion } from '../../shared/components/selector-ubicacion';
import { PATRON_TELEFONO } from '../auth/registro';

@Component({
  selector: 'app-habitacion-form',
  imports: [ReactiveFormsModule, RouterLink, SelectorUbicacion],
  template: `
    <a routerLink="/mis-habitaciones" class="volver">← Mis habitaciones</a>
    <section class="panel">
      <h1>{{ id() ? 'Editar habitación' : 'Nueva habitación' }}</h1>
      @if (cargando()) {
        <p class="estado">Cargando…</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="guardar()">
          <label>Título <input formControlName="titulo" maxlength="120" /></label>
          <label>Descripción <textarea formControlName="descripcion" rows="5" maxlength="2000"></textarea></label>
          <div class="fila">
            <label>Precio mensual (S/) <input type="number" formControlName="precioMensual" min="0.01" step="0.01" /></label>
            <label>Camas <input type="number" formControlName="cantidadCamas" min="1" max="20" /></label>
          </div>
          <fieldset>
            <legend>Ubicación</legend>
            <app-selector-ubicacion [inicial]="distritoInicial()" textoVacio="Elegir…" (cambio)="cambiarUbicacion($event)" />
            <small>¿No aparece tu distrito? <a routerLink="/ubicaciones">Agrégalo aquí</a>.</small>
          </fieldset>
          <label>Dirección (opcional) <input formControlName="direccion" maxlength="250" /></label>
          <label>Teléfono de contacto <input formControlName="telefonoContacto" /></label>
          <label>URL de la imagen (opcional) <input formControlName="urlImagen" placeholder="https://…" /></label>
          @if (form.value.urlImagen && form.controls.urlImagen.valid) {
            <img class="vista-previa" [src]="form.value.urlImagen" alt="Vista previa" />
          }
          @if (error()) {
            <p class="alerta error">{{ error() }}</p>
          }
          <button class="boton" type="submit" [disabled]="form.invalid || enviando()">
            {{ enviando() ? 'Guardando…' : 'Guardar' }}
          </button>
          @if (!id()) {
            <p class="nota">Se guarda como borrador. Publícala desde "Mis habitaciones".</p>
          }
        </form>
      }
    </section>
  `,
})
export class HabitacionForm implements OnInit {
  private readonly servicio = inject(HabitacionesUseCases);
  private readonly router = inject(Router);

  /** Viene de la ruta /mis-habitaciones/:id/editar; vacío al crear. */
  readonly id = input<string>();

  protected readonly form = inject(FormBuilder).group({
    titulo: ['', [Validators.required, Validators.maxLength(120)]],
    descripcion: ['', [Validators.required, Validators.maxLength(2000)]],
    precioMensual: [null as number | null, [Validators.required, Validators.min(0.01)]],
    cantidadCamas: [null as number | null, [Validators.min(1), Validators.max(20)]],
    distritoId: [null as number | null, Validators.required],
    direccion: ['', Validators.maxLength(250)],
    telefonoContacto: ['', [Validators.required, Validators.pattern(PATRON_TELEFONO)]],
    urlImagen: ['', [Validators.maxLength(500), Validators.pattern(/^https?:\/\/\S+$/)]],
  });
  protected readonly distritoInicial = signal<Distrito | null>(null);
  protected readonly cargando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.id());
    if (!id) return;
    this.cargando.set(true);
    // GET /habitaciones/{id} solo devuelve publicadas, así que buscamos en las propias.
    this.servicio.mias().subscribe({
      next: (lista) => {
        const h = lista.find((x) => x.id === id);
        if (!h) {
          this.error.set('Habitación no encontrada');
        } else {
          this.distritoInicial.set(h.distrito);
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

  protected cambiarUbicacion(s: SeleccionUbicacion): void {
    this.form.controls.distritoId.setValue(s.distrito?.id ?? null);
  }

  protected guardar(): void {
    const v = this.form.getRawValue();
    const datos: HabitacionRequest = {
      titulo: v.titulo!.trim(),
      descripcion: v.descripcion!.trim(),
      precioMensual: v.precioMensual!,
      distritoId: v.distritoId!,
      cantidadCamas: v.cantidadCamas || null,
      direccion: v.direccion?.trim() || null,
      telefonoContacto: v.telefonoContacto!.trim(),
      urlImagen: v.urlImagen?.trim() || null,
    };
    const id = Number(this.id());
    const peticion = id ? this.servicio.actualizar(id, datos) : this.servicio.crear(datos);
    this.enviando.set(true);
    this.error.set(null);
    peticion.subscribe({
      next: () => this.router.navigateByUrl('/mis-habitaciones'),
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }
}
