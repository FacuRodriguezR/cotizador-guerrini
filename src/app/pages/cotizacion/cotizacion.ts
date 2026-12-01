import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Neumatico, SUCURSALES, imagenNeumatico, stockDisponible } from '../../interface/catalogo';
import { CotizacionService, DESCUENTO_CONTADO, precioContado } from '../../services/cotizacion';

/** Alícuota de IVA. Se asume que los precios de lista YA incluyen IVA. */
const IVA = 0.21;

@Component({
  selector: 'app-cotizacion',
  imports: [RouterLink],
  templateUrl: './cotizacion.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cotizacion {
  protected readonly cotizacion = inject(CotizacionService);
  protected readonly descuento = Math.round(DESCUENTO_CONTADO * 100);
  protected readonly ivaPct = Math.round(IVA * 100);
  protected readonly precioContado = precioContado;
  protected readonly imagen = imagenNeumatico;

  // ---- Totales ----
  readonly bonificacion = computed(() => this.cotizacion.totalRegular() - this.cotizacion.totalContado());
  readonly netoGravado = computed(() => Math.round(this.cotizacion.totalContado() / (1 + IVA)));
  readonly montoIva = computed(() => this.cotizacion.totalContado() - this.netoGravado());

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  precio(valor: number): string {
    return this.formatoPrecio.format(valor);
  }

  estadoStock(n: Neumatico): { label: string; clase: string } {
    const total = stockDisponible(n);
    if (total <= 0) return { label: 'Sin stock', clase: 'bg-red-100 text-red-700 ring-red-200' };
    if (total <= 10) return { label: 'Bajo', clase: 'bg-amber-100 text-amber-800 ring-amber-200' };
    return { label: 'Disponible', clase: 'bg-emerald-100 text-emerald-800 ring-emerald-200' };
  }

  confirmar(): void {
    // TODO: enviar al backend cuando esté el endpoint
    console.log('Cotización', this.cotizacion.items());
  }

  // ---- Cantidad con control de stock ----

  /** Mensaje del aviso de stock (null = oculto) */
  readonly alerta = signal<string | null>(null);
  private timerAlerta?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerAlerta));
  }

  stockDe(n: Neumatico): number {
    return stockDisponible(n);
  }

  /** Sucursales que suman al stock vendible y tienen unidades */
  sucursalesConStock(n: Neumatico): { nombre: string; cantidad: number }[] {
    return SUCURSALES.flatMap((s, i) =>
      s.semaforo && (n.stock[i] ?? 0) > 0 ? [{ nombre: s.nombre, cantidad: n.stock[i] }] : [],
    );
  }

  sumar(n: Neumatico, delta: number): void {
    const actual = this.cotizacion.cantidades().get(n.articulo) ?? 0;
    this.validarYSetear(n, actual + delta);
  }

  onCantidad(n: Neumatico, event: Event): void {
    const input = event.target as HTMLInputElement;
    const valor = Number(input.value);
    const final = this.validarYSetear(n, Number.isFinite(valor) ? valor : 1);
    input.value = String(final);
  }

  cerrarAlerta(): void {
    clearTimeout(this.timerAlerta);
    this.alerta.set(null);
  }

  private validarYSetear(n: Neumatico, pedida: number): number {
    const max = stockDisponible(n);
    let cantidad = Math.max(1, Math.floor(pedida));

    if (cantidad > max) {
      this.mostrarAlerta(
        max <= 0
          ? `No hay stock disponible de ${n.medida} ${n.diseno}.`
          : `Solo hay ${max} ${max === 1 ? 'unidad disponible' : 'unidades disponibles'} de ${n.medida} ${n.diseno}.`,
      );
      cantidad = Math.max(1, max);
    }

    this.cotizacion.setCantidad(n.articulo, cantidad);
    return cantidad;
  }

  private mostrarAlerta(mensaje: string): void {
    clearTimeout(this.timerAlerta);
    this.alerta.set(mensaje);
    this.timerAlerta = setTimeout(() => this.alerta.set(null), 4000);
  }
}