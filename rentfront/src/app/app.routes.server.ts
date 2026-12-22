import { RenderMode, ServerRoute } from '@angular/ssr';

// La sesión se guarda en localStorage del navegador, así que todas las rutas se renderizan en el cliente.
export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
