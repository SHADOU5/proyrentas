import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';
import { Habitacion, HabitacionRequest } from '../../domain/models';

export interface FiltrosBusqueda {
  region?: string | null;
  provincia?: string | null;
  distrito?: string | null;
}

@Injectable({ providedIn: 'root' })
export class HabitacionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/habitaciones`;

  buscar(filtros: FiltrosBusqueda): Observable<Habitacion[]> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor) params = params.set(clave, valor);
    }
    return this.http.get<Habitacion[]>(this.url, { params });
  }

  obtener(id: number): Observable<Habitacion> {
    return this.http.get<Habitacion>(`${this.url}/${id}`);
  }

  mias(): Observable<Habitacion[]> {
    return this.http.get<Habitacion[]>(`${this.url}/mias`);
  }

  todas(): Observable<Habitacion[]> {
    return this.http.get<Habitacion[]>(`${this.url}/todas`);
  }

  cambiarSuspension(id: number, suspendida: boolean): Observable<Habitacion> {
    return this.http.patch<Habitacion>(`${this.url}/${id}/suspension`, { suspendida });
  }

  crear(datos: HabitacionRequest): Observable<Habitacion> {
    return this.http.post<Habitacion>(this.url, datos);
  }

  actualizar(id: number, datos: HabitacionRequest): Observable<Habitacion> {
    return this.http.put<Habitacion>(`${this.url}/${id}`, datos);
  }

  cambiarPublicacion(id: number, publicada: boolean): Observable<Habitacion> {
    return this.http.patch<Habitacion>(`${this.url}/${id}/publicacion`, { publicada });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  subirFoto(id: number, archivo: File): Observable<Habitacion> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<Habitacion>(`${this.url}/${id}/fotos`, datos);
  }

  quitarFoto(id: number, nombre: string): Observable<Habitacion> {
    return this.http.delete<Habitacion>(`${this.url}/${id}/fotos/${nombre}`);
  }

  urlFoto(nombre: string): string {
    return `${this.url}/fotos/${nombre}`;
  }
}