import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import { mensajeDeError } from '../../shared/errores';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="acceso">
      <div class="acceso-formulario">
        <div class="acceso-contenido">
          <span class="acceso-etiqueta">Acceso seguro</span>
          <h1>Iniciar sesión</h1>
          <p class="acceso-intro">Gestiona tus alquileres en Rentas.</p>
          @if (registrado()) {
            <p class="alerta exito">Cuenta creada. Ya puedes iniciar sesión.</p>
          }
          <form [formGroup]="form" (ngSubmit)="enviar()">
            <label>Correo electrónico
              <input type="email" formControlName="correo" autocomplete="email" placeholder="nombre@correo.com" />
            </label>
            <label>Contraseña
              <span class="clave-campo">
                <input [type]="mostrarClave() ? 'text' : 'password'" formControlName="clave" autocomplete="current-password" placeholder="Tu contraseña" />
                <button type="button" (click)="mostrarClave.set(!mostrarClave())" [attr.aria-pressed]="mostrarClave()">
                  {{ mostrarClave() ? 'Ocultar' : 'Mostrar' }}
                </button>
              </span>
            </label>
            @if (error()) {
              <p class="alerta error" role="alert">{{ error() }}</p>
            }
            <button class="boton acceso-entrar" type="submit" [disabled]="form.invalid || enviando()">
              {{ enviando() ? 'Entrando…' : 'Entrar' }} <span aria-hidden="true">→</span>
            </button>
          </form>
          <p class="acceso-registro">¿No tienes cuenta? <a routerLink="/registro">Regístrate</a></p>
        </div>
      </div>
      <div class="acceso-foto" aria-hidden="true"></div>
    </section>
  `,
})
export class Login {
  private readonly auth = inject(AuthUseCases);
  private readonly router = inject(Router);

  readonly volver = input<string>();
  readonly registrado = input<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', Validators.required],
  });
  protected readonly mostrarClave = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    if (this.form.invalid || this.enviando()) return;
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
