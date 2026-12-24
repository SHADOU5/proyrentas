import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, of } from 'rxjs';
import { AuthService } from './auth.service';

/** Solo deja pasar al administrador. El backend también lo comprueba en cada petición. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.autenticado()) {
    return router.createUrlTree(['/login'], { queryParams: { volver: state.url } });
  }
  // Al recargar la página, el perfil todavía no se ha pedido.
  const usuario = auth.usuario() ? of(auth.usuario()) : auth.cargarPerfil();
  return usuario.pipe(map((u) => u?.rol === 'ADMIN' || router.createUrlTree(['/'])));
};