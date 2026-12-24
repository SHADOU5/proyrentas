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
    <section class="acceso registro">
      <div class="acceso-formulario">
        <div class="acceso-contenido">
          <span class="acceso-etiqueta">Comienza gratis</span>
          <h1>Crear cuenta</h1>
          <p class="acceso-intro">Regístrate para encontrar y publicar habitaciones en todo el Perú.</p>
          <form [formGroup]="form" (ngSubmit)="enviar()">
            <label>Nombre completo
              <input formControlName="nombre" autocomplete="name" placeholder="Ej. Juan Pérez" />
            </label>
            <label>Correo electrónico
              <input type="email" formControlName="correo" autocomplete="email" placeholder="ejemplo@correo.com" />
            </label>
            <label>Contraseña
              <span class="clave-campo">
                <input [type]="mostrarClave() ? 'text' : 'password'" formControlName="clave" autocomplete="new-password" placeholder="Mínimo 8 caracteres" />
                <button type="button" (click)="mostrarClave.set(!mostrarClave())" [attr.aria-pressed]="mostrarClave()">
                  {{ mostrarClave() ? 'Ocultar' : 'Mostrar' }}
                </button>
              </span>
              <small>Mínimo 8 caracteres.</small>
            </label>
            <label>Teléfono (opcional)
              <input type="tel" formControlName="telefono" autocomplete="tel" placeholder="+51 987 654 321" />
            </label>
            <div class="aceptacion">
              <input id="acepta" type="checkbox" formControlName="acepta" />
              <label for="acepta">Acepto los <a routerLink="/terminos" target="_blank" rel="noopener">Términos y Condiciones</a> y la <a routerLink="/privacidad" target="_blank" rel="noopener">Política de Privacidad</a></label>
            </div>
            @if (error()) { <p class="alerta error" role="alert">{{ error() }}</p> }
            <button class="boton acceso-entrar" type="submit" [disabled]="form.invalid || enviando()">
              {{ enviando() ? 'Creando…' : 'Crear cuenta' }} <span aria-hidden="true">→</span>
            </button>
          </form>
          <p class="acceso-registro">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
        </div>
      </div>
      <div class="acceso-foto registro-foto" aria-hidden="true"></div>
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
    acepta: [false, Validators.requiredTrue],
  });
  protected readonly mostrarClave = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    if (this.form.invalid || this.enviando()) return;
    const { nombre, correo, clave, telefono } = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.auth.registrar({ nombre: nombre.trim(), correo: correo.trim(), clave, telefono: telefono.trim() || null }).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { registrado: 1 } }),
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }
}
