import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_URL } from '../config/api.config';
import { AuthService } from './auth.service';

const conToken = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

/**
 * Agrega el JWT a las peticiones al backend. Si el backend responde 401,
 * intenta renovar los tokens una vez y repite la petición.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const esApi = req.url.startsWith(API_URL);
  const esAuthPublica = req.url.endsWith('/auth/login') || req.url.endsWith('/auth/refresh');
  if (!esApi || esAuthPublica) {
    return next(req);
  }

  return next(conToken(req, auth.token)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !auth.token) {
        return throwError(() => error);
      }
      return auth.renovar().pipe(
        // Solo se cierra la sesión si falla la renovación, no si falla la petición repetida.
        catchError(() => {
          auth.limpiarSesion();
          router.navigate(['/login'], { queryParams: { volver: router.url } });
          return throwError(() => error);
        }),
        switchMap((tokens) => next(conToken(req, tokens.accessToken))),
      );
    }),
  );
};