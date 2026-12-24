import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import { mensajeDeError } from '../../shared/errores';

export const PATRON_TELEFONO = /^[+0-9() .-]{7,30}$/;

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="panel angosto">
      <h1>Crear cuenta</h1>
      <form [formGroup]="form" (ngSubmit)="enviar()">
        <label>Nombre <input formControlName="nombre" autocomplete="name" /></label>
        <label>Correo <input type="email" formControlName="correo" autocomplete="email" /></label>
        <label>
          Contraseña
          <input type="password" formControlName="clave" autocomplete="new-password" />
          <small>Mínimo 8 caracteres.</small>
        </label>
        <label>Teléfono (opcional) <input formControlName="telefono" autocomplete="tel" /></label>
        @if (error()) {
          <p class="alerta error">{{ error() }}</p>
        }
        <button class="boton" type="submit" [disabled]="form.invalid || enviando()">
          {{ enviando() ? 'Creando…' : 'Crear cuenta' }}
        </button>
      </form>
      <p>¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
    </section>
  `,
})
export class Registro {
  private readonly auth = inject(AuthUseCases);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    clave: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    telefono: ['', Validators.pattern(PATRON_TELEFONO)],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.auth.registrar({ ...v, telefono: v.telefono.trim() || null }).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { registrado: 1 } }),
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }
}
