import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import { mensajeDeError } from '../../shared/errores';
import { PATRON_TELEFONO } from './registro';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="panel angosto">
      <h1>Mi perfil</h1>
      @if (auth.usuario(); as u) {
        <p class="nota">Miembro desde {{ u.fechaRegistro | date: 'longDate' }}</p>
      }
      <form [formGroup]="form" (ngSubmit)="guardar()">
        <label>Nombre <input formControlName="nombre" /></label>
        <label>Correo <input type="email" formControlName="correo" /></label>
        <label>Teléfono <input formControlName="telefono" /></label>
        <label>
          Nueva contraseña
          <input type="password" formControlName="clave" autocomplete="new-password" />
          <small>Déjala vacía para mantener la actual.</small>
        </label>
        @if (mensaje()) {
          <p class="alerta exito">{{ mensaje() }}</p>
        }
        @if (error()) {
          <p class="alerta error">{{ error() }}</p>
        }
        <button class="boton" type="submit" [disabled]="form.invalid || enviando()">Guardar cambios</button>
      </form>
    </section>
  `,
})
export class Perfil implements OnInit {
  protected readonly auth = inject(AuthUseCases);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email]],
    telefono: ['', Validators.pattern(PATRON_TELEFONO)],
    clave: ['', [Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly enviando = signal(false);
  protected readonly mensaje = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.auth.cargarPerfil().subscribe((u) => {
      if (u) this.form.patchValue({ nombre: u.nombre, correo: u.correo, telefono: u.telefono ?? '' });
    });
  }

  protected guardar(): void {
    const v = this.form.getRawValue();
    const cambiaCorreo = v.correo.trim().toLowerCase() !== this.auth.usuario()?.correo;
    const cambiaClave = !!v.clave;
    this.enviando.set(true);
    this.mensaje.set(null);
    this.error.set(null);
    this.auth
      .actualizarPerfil({ ...v, telefono: v.telefono.trim() || null, clave: v.clave || null })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.form.controls.clave.reset();
          if (cambiaCorreo || cambiaClave) {
            // El backend invalida la sesión al cambiar correo o contraseña.
            alert('Datos actualizados. Vuelve a iniciar sesión con tus nuevos datos.');
            this.auth.limpiarSesion();
            location.assign('/login');
          } else {
            this.mensaje.set('Perfil actualizado');
          }
        },
        error: (e) => {
          this.error.set(mensajeDeError(e));
          this.enviando.set(false);
        },
      });
  }
}
