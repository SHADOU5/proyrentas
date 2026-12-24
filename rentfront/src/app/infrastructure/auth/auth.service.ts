import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_URL } from '../config/api.config';
import { ActualizarUsuarioRequest, RegistroRequest, TokenResponse, Usuario } from '../../domain/models';

const CLAVE_ACCESS = 'rentas.accessToken';
const CLAVE_REFRESH = 'rentas.refreshToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly enNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly accessToken = signal<string | null>(this.leer(CLAVE_ACCESS));
  private refreshToken: string | null = this.leer(CLAVE_REFRESH);
  private renovacionEnCurso: Observable<TokenResponse> | null = null;

  readonly usuario = signal<Usuario | null>(null);
  readonly autenticado = computed(() => this.accessToken() !== null);
  readonly esAdmin = computed(() => this.usuario()?.rol === 'ADMIN');

  constructor() {
    if (this.autenticado()) {
      queueMicrotask(() => this.cargarPerfil().subscribe());
    }
  }

  get token(): string | null {
    return this.accessToken();
  }

  registrar(datos: RegistroRequest): Observable<Usuario> {
    return this.http.post<Usuario>(`${API_URL}/usuarios`, datos);
  }

  /** Inicia sesión y devuelve el perfil, para saber si es administrador. */
  login(correo: string, clave: string): Observable<Usuario | null> {
    return this.http
      .post<TokenResponse>(`${API_URL}/auth/login`, { correo, clave })
      .pipe(
        tap((tokens) => this.guardar(tokens)),
        switchMap(() => this.cargarPerfil()),
      );
  }

  /** Pide tokens nuevos. Si ya hay una renovación en curso, reutiliza la misma petición. */
  renovar(): Observable<TokenResponse> {
    if (!this.refreshToken) {
      return throwError(() => new Error('Sin refresh token'));
    }
    if (!this.renovacionEnCurso) {
      this.renovacionEnCurso = this.http
        .post<TokenResponse>(`${API_URL}/auth/refresh`, { refreshToken: this.refreshToken })
        .pipe(
          tap((tokens) => this.guardar(tokens)),
          finalize(() => (this.renovacionEnCurso = null)),
          shareReplay(1),
        );
    }
    return this.renovacionEnCurso;
  }

  logout(): void {
    const peticion = this.autenticado()
      ? this.http.post<void>(`${API_URL}/auth/logout`, {}).pipe(catchError(() => of(undefined)))
      : of(undefined);
    peticion.subscribe(() => {
      this.limpiarSesion();
      this.router.navigateByUrl('/');
    });
  }

  limpiarSesion(): void {
    this.accessToken.set(null);
    this.refreshToken = null;
    this.usuario.set(null);
    if (this.enNavegador) {
      localStorage.removeItem(CLAVE_ACCESS);
      localStorage.removeItem(CLAVE_REFRESH);
    }
  }

  cargarPerfil(): Observable<Usuario | null> {
    return this.http.get<Usuario>(`${API_URL}/usuarios/me`).pipe(
      tap((u) => this.usuario.set(u)),
      catchError(() => of(null)),
    );
  }

  actualizarPerfil(datos: ActualizarUsuarioRequest): Observable<Usuario> {
    return this.http.put<Usuario>(`${API_URL}/usuarios/me`, datos).pipe(
      tap((u) => this.usuario.set(u)),
    );
  }

  private guardar(tokens: TokenResponse): void {
    this.accessToken.set(tokens.accessToken);
    this.refreshToken = tokens.refreshToken;
    if (this.enNavegador) {
      localStorage.setItem(CLAVE_ACCESS, tokens.accessToken);
      localStorage.setItem(CLAVE_REFRESH, tokens.refreshToken);
    }
  }

  private leer(clave: string): string | null {
    return this.enNavegador ? localStorage.getItem(clave) : null;
  }
}