import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import { mensajeDeError } from '../../shared/errores';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="panel angosto">
      <h1>Iniciar sesión</h1>
      @if (registrado()) {
        <p class="alerta exito">Cuenta creada. Ya puedes iniciar sesión.</p>
      }
      <form [formGroup]="form" (ngSubmit)="enviar()">
        <label>Correo <input type="email" formControlName="correo" autocomplete="email" /></label>
        <label>Contraseña <input type="password" formControlName="clave" autocomplete="current-password" /></label>
        @if (error()) {
          <p class="alerta error">{{ error() }}</p>
        }
        <button class="boton" type="submit" [disabled]="form.invalid || enviando()">
          {{ enviando() ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
      <p>¿No tienes cuenta? <a routerLink="/registro">Regístrate</a></p>
    </section>
  `,
})
export class Login {
  private readonly auth = inject(AuthUseCases);
  private readonly router = inject(Router);

  /** Ruta a la que se vuelve después de iniciar sesión (?volver=...). */
  readonly volver = input<string>();
  readonly registrado = input<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', Validators.required],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    const { correo, clave } = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.auth.login(correo, clave).subscribe({
      next: (u) =>
        this.router.navigateByUrl(this.volver() || (u?.rol === 'ADMIN' ? '/admin' : '/mis-habitaciones')),
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }
}
