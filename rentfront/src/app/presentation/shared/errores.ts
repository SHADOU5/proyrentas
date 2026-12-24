import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../../domain/models';

/** Convierte un error HTTP del backend en un texto legible para el usuario. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. ¿Está encendido el backend en el puerto 8080?';
    }
    const cuerpo = error.error as Partial<ApiError> | null;
    if (cuerpo?.mensaje) {
      const detalles = Object.entries(cuerpo.detalles ?? {})
        .map(([campo, msg]) => `${campo}: ${msg}`)
        .join(' · ');
      return detalles ? `${cuerpo.mensaje} (${detalles})` : cuerpo.mensaje;
    }
    return `Error ${error.status}`;
  }
  return 'Ocurrió un error inesperado';
}
