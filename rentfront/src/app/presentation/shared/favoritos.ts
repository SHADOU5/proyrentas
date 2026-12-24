import { Injectable, signal } from '@angular/core';

const CLAVE = 'rentas.favoritos';

/** Alquileres marcados con el corazón. Se guardan solo en este navegador. */
@Injectable({ providedIn: 'root' })
export class Favoritos {
  readonly ids = signal<number[]>(this.leer());

  tiene(id: number): boolean {
    return this.ids().includes(id);
  }

  alternar(id: number): void {
    this.ids.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    try {
      localStorage.setItem(CLAVE, JSON.stringify(this.ids()));
    } catch {
      // Si el navegador no permite guardar, el corazón funciona hasta cerrar la página.
    }
  }

  private leer(): number[] {
    try {
      const guardados = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
      return Array.isArray(guardados) ? guardados : [];
    } catch {
      return [];
    }
  }
}