import { Injectable, PLATFORM_ID, computed, effect, inject, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap } from 'rxjs';
import { Article } from '../interface/articulos';
import { OrderResponse } from '../interface/pedidos';
import { AuthService } from './auth';
import { CatalogoService } from './catalogo';
import { OrdersService } from './orders';

/** Límites de POST /api/orders */
export const MAX_ITEMS_PEDIDO = 100;
export const MAX_CANTIDAD = 9999;

export interface ItemCotizacion {
  /** Copia del artículo al momento de agregarlo (se refresca con el catálogo) */
  articulo: Article;
  cantidad: number;
}

const STORAGE_KEY = 'cotizacion_v2';

@Injectable({ providedIn: 'root' })
export class CotizacionService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly catalogo = inject(CatalogoService);

  private readonly _items = signal<ItemCotizacion[]>(this.leer());
  readonly items = this._items.asReadonly();

  /** articulo → cantidad */
  readonly cantidades = computed(
    () => new Map(this._items().map((i) => [i.articulo.articulo, i.cantidad])),
  );
  readonly totalUnidades = computed(() => this._items().reduce((t, i) => t + i.cantidad, 0));
  /** Mismo cálculo que el backend: suma de precio × cantidad */
  readonly total = computed(() => this._items().reduce((t, i) => t + i.articulo.precio * i.cantidad, 0));
  readonly lleno = computed(() => this._items().length >= MAX_ITEMS_PEDIDO);

  constructor() {
    effect(() => this.guardar(this._items()));

    // Al cerrar sesión se vacía (la cotización es del cliente logueado)
    effect(() => {
      if (!this.auth.token()) untracked(() => this._items.set([]));
    });

    // Cuando llega el catálogo, actualiza precio y stock de lo cotizado
    effect(() => {
      if (!this.catalogo.cargado()) return;
      untracked(() =>
        this._items.update((items) =>
          items.map((i) => ({ ...i, articulo: this.catalogo.buscar(i.articulo.articulo) ?? i.articulo })),
        ),
      );
    });
  }

  esta(articulo: number): boolean {
    return this.cantidades().has(articulo);
  }

  /** Agrega con cantidad 1. Devuelve false si ya hay 100 artículos distintos. */
  agregar(articulo: Article): boolean {
    if (this.esta(articulo.articulo)) return true;
    if (this.lleno()) return false;
    this._items.update((items) => [...items, { articulo, cantidad: 1 }]);
    return true;
  }

  /** Agrega o quita. Devuelve false si no se pudo agregar por el límite. */
  toggle(articulo: Article): boolean {
    if (this.esta(articulo.articulo)) {
      this.quitar(articulo.articulo);
      return true;
    }
    return this.agregar(articulo);
  }

  setCantidad(articulo: number, cantidad: number): void {
    const valor = Math.min(MAX_CANTIDAD, Math.max(1, Math.floor(cantidad) || 1));
    this._items.update((items) =>
      items.map((i) => (i.articulo.articulo === articulo ? { ...i, cantidad: valor } : i)),
    );
  }

  sumar(articulo: number, delta: number): void {
    this.setCantidad(articulo, (this.cantidades().get(articulo) ?? 0) + delta);
  }

  quitar(articulo: number): void {
    this._items.update((items) => items.filter((i) => i.articulo.articulo !== articulo));
  }

  limpiar(): void {
    this._items.set([]);
  }

  /** POST /api/orders con lo cotizado. Si sale bien, vacía la cotización. */
  confirmar(comentario?: string): Observable<OrderResponse> {
    return this.orders
      .create({
        items: this._items().map((i) => ({ articulo: i.articulo.articulo, cantidad: i.cantidad })),
        comentario,
      })
      .pipe(tap(() => this.limpiar()));
  }

  // ---- Persistencia (solo navegador, por SSR) ----
  private leer(): ItemCotizacion[] {
    if (!this.isBrowser) return [];
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  private guardar(items: ItemCotizacion[]): void {
    if (this.isBrowser) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }
}