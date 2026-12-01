import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Neumatico, NEUMATICOS } from '../interface/catalogo';


/** Descuento por pago contado (placeholder hasta que lo defina el backend). */
export const DESCUENTO_CONTADO = 0.45;

export function precioContado(precio: number): number {
  return Math.round(precio * (1 - DESCUENTO_CONTADO));
}

export interface ItemCotizacion {
  neumatico: Neumatico;
  cantidad: number;
}

const STORAGE_KEY = 'cotizacion';

@Injectable({ providedIn: 'root' })
export class CotizacionService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly porArticulo = new Map(NEUMATICOS.map((n) => [n.articulo, n]));

  /** articulo → cantidad (en el orden en que se agregaron) */
  private readonly _cantidades = signal<ReadonlyMap<number, number>>(this.leer());
  readonly cantidades = this._cantidades.asReadonly();

  readonly items = computed<ItemCotizacion[]>(() =>
    [...this._cantidades()]
      .map(([articulo, cantidad]) => ({ neumatico: this.porArticulo.get(articulo)!, cantidad }))
      .filter((item) => !!item.neumatico),
  );

  readonly totalUnidades = computed(() => this.items().reduce((t, i) => t + i.cantidad, 0));
  readonly totalRegular = computed(() =>
    this.items().reduce((t, i) => t + i.neumatico.precio * i.cantidad, 0),
  );
  readonly totalContado = computed(() =>
    this.items().reduce((t, i) => t + precioContado(i.neumatico.precio) * i.cantidad, 0),
  );

  constructor() {
    // Guarda en cada cambio, así la cotización sobrevive a un F5
    effect(() => this.guardar(this._cantidades()));
  }

  esta(articulo: number): boolean {
    return this._cantidades().has(articulo);
  }

  toggle(articulo: number): void {
    this.esta(articulo) ? this.quitar(articulo) : this.setCantidad(articulo, 1);
  }

  setCantidad(articulo: number, cantidad: number): void {
    this._cantidades.update((actual) => new Map(actual).set(articulo, Math.max(1, Math.floor(cantidad))));
  }

  sumar(articulo: number, delta: number): void {
    this.setCantidad(articulo, (this._cantidades().get(articulo) ?? 0) + delta);
  }

  quitar(articulo: number): void {
    this._cantidades.update((actual) => {
      const siguiente = new Map(actual);
      siguiente.delete(articulo);
      return siguiente;
    });
  }

  limpiar(): void {
    this._cantidades.set(new Map());
  }

  // ---- Persistencia (solo navegador, por SSR) ----
  private leer(): Map<number, number> {
    if (!this.isBrowser) return new Map();
    try {
      return new Map(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
    } catch {
      return new Map();
    }
  }

  private guardar(cantidades: ReadonlyMap<number, number>): void {
    if (this.isBrowser) localStorage.setItem(STORAGE_KEY, JSON.stringify([...cantidades]));
  }
}