import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { Distrito, Provincia, Region } from '../../../domain/models';
import { UbicacionesUseCases } from '../../../application/use-cases/ubicaciones.use-cases';

export interface SeleccionUbicacion {
  region: Region | null;
  provincia: Provincia | null;
  distrito: Distrito | null;
}

/**
 * Tres listas encadenadas: región → provincia → distrito.
 * Al elegir una región se cargan sus provincias, y así sucesivamente.
 */
@Component({
  selector: 'app-selector-ubicacion',
  template: `
    <label>
      Región
      <select [disabled]="deshabilitado()" (change)="elegirRegion($any($event.target).value)">
        <option value="">{{ textoVacio() }}</option>
        @for (r of regiones(); track r.id) {
          <option [value]="r.id" [selected]="r.id === region()?.id">{{ r.nombre }}</option>
        }
      </select>
    </label>
    <label>
      Provincia
      <select [disabled]="deshabilitado() || !region()" (change)="elegirProvincia($any($event.target).value)">
        <option value="">{{ textoVacio() }}</option>
        @for (p of provincias(); track p.id) {
          <option [value]="p.id" [selected]="p.id === provincia()?.id">{{ p.nombre }}</option>
        }
      </select>
    </label>
    <label>
      Distrito
      <select [disabled]="deshabilitado() || !provincia()" (change)="elegirDistrito($any($event.target).value)">
        <option value="">{{ textoVacio() }}</option>
        @for (d of distritos(); track d.id) {
          <option [value]="d.id" [selected]="d.id === distrito()?.id">{{ d.nombre }}</option>
        }
      </select>
    </label>
  `,
  host: { class: 'selector-ubicacion' },
})
export class SelectorUbicacion implements OnInit {
  private readonly ubicaciones = inject(UbicacionesUseCases);

  /** Distrito ya elegido (por ejemplo, al editar una habitación). */
  readonly inicial = input<Distrito | null>(null);
  readonly textoVacio = input('Todas');
  readonly deshabilitado = input(false);
  readonly cambio = output<SeleccionUbicacion>();

  protected readonly regiones = signal<Region[]>([]);
  protected readonly provincias = signal<Provincia[]>([]);
  protected readonly distritos = signal<Distrito[]>([]);
  protected readonly region = signal<Region | null>(null);
  protected readonly provincia = signal<Provincia | null>(null);
  protected readonly distrito = signal<Distrito | null>(null);

  ngOnInit(): void {
    this.ubicaciones.regiones().subscribe((r) => this.regiones.set(r));
    const d = this.inicial();
    if (d) {
      this.region.set(d.provincia.region);
      this.provincia.set(d.provincia);
      this.distrito.set(d);
      this.ubicaciones.provincias(d.provincia.region.id).subscribe((p) => this.provincias.set(p));
      this.ubicaciones.distritos(d.provincia.id).subscribe((ds) => this.distritos.set(ds));
    }
  }

  /** Recarga las regiones (útil después de crear una nueva). */
  recargar(): void {
    this.ubicaciones.regiones().subscribe((r) => this.regiones.set(r));
    const r = this.region();
    if (r) this.ubicaciones.provincias(r.id).subscribe((p) => this.provincias.set(p));
    const p = this.provincia();
    if (p) this.ubicaciones.distritos(p.id).subscribe((d) => this.distritos.set(d));
  }

  protected elegirRegion(id: string): void {
    const region = this.regiones().find((r) => r.id === Number(id)) ?? null;
    this.region.set(region);
    this.provincia.set(null);
    this.distrito.set(null);
    this.provincias.set([]);
    this.distritos.set([]);
    if (region) this.ubicaciones.provincias(region.id).subscribe((p) => this.provincias.set(p));
    this.emitir();
  }

  protected elegirProvincia(id: string): void {
    const provincia = this.provincias().find((p) => p.id === Number(id)) ?? null;
    this.provincia.set(provincia);
    this.distrito.set(null);
    this.distritos.set([]);
    if (provincia) this.ubicaciones.distritos(provincia.id).subscribe((d) => this.distritos.set(d));
    this.emitir();
  }

  protected elegirDistrito(id: string): void {
    this.distrito.set(this.distritos().find((d) => d.id === Number(id)) ?? null);
    this.emitir();
  }

  private emitir(): void {
    this.cambio.emit({ region: this.region(), provincia: this.provincia(), distrito: this.distrito() });
  }
}
