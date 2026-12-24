import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';
import { Distrito, Provincia, Region } from '../../domain/models';

@Injectable({ providedIn: 'root' })
export class UbicacionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/ubicaciones`;

  regiones(): Observable<Region[]> {
    return this.http.get<Region[]>(`${this.url}/regiones`);
  }

  provincias(regionId: number): Observable<Provincia[]> {
    return this.http.get<Provincia[]>(`${this.url}/regiones/${regionId}/provincias`);
  }

  distritos(provinciaId: number): Observable<Distrito[]> {
    return this.http.get<Distrito[]>(`${this.url}/provincias/${provinciaId}/distritos`);
  }

  crearRegion(nombre: string): Observable<Region> {
    return this.http.post<Region>(`${this.url}/regiones`, { nombre });
  }

  crearProvincia(regionId: number, nombre: string): Observable<Provincia> {
    return this.http.post<Provincia>(`${this.url}/regiones/${regionId}/provincias`, { nombre });
  }

  crearDistrito(provinciaId: number, nombre: string): Observable<Distrito> {
    return this.http.post<Distrito>(`${this.url}/provincias/${provinciaId}/distritos`, { nombre });
  }
}
