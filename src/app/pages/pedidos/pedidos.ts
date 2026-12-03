import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { Paginated } from '../../interface/paginado';
import { OrderSummary, OrdersQuery } from '../../interface/pedidos';
import { mensajeError } from '../../services/api-utils';
import { OrdersService } from '../../services/orders';
import { PedidoDetalle } from '../pedido-detalle/pedido-detalle';

interface EstadoListado {
  cargando: boolean;
  resultado: Paginated<OrderSummary> | null;
  error: string | null;
}

const POR_PAGINA = 20;

@Component({
  selector: 'app-pedidos',
  imports: [PedidoDetalle],
  templateUrl: './pedidos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pedidos {
  private readonly orders = inject(OrdersService);

  // ---- Filtros ----
  readonly desde = signal('');
  readonly hasta = signal('');
  readonly nroPedido = signal('');
  readonly page = signal(1);

  /** Pedido abierto en el popup de detalle (null = cerrado) */
  readonly seleccionado = signal<number | null>(null);

  readonly rangoInvalido = computed(() => !!this.desde() && !!this.hasta() && this.desde() > this.hasta());

  private readonly query = computed<OrdersQuery>(() => ({
    page: this.page(),
    limit: POR_PAGINA,
    desde: this.desde() || undefined,
    hasta: this.hasta() || undefined,
    nroPedido: Number(this.nroPedido()) > 0 ? Number(this.nroPedido()) : undefined,
  }));

  /** GET /api/orders — se vuelve a pedir cada vez que cambian filtros o página */
  readonly estado = toSignal(
    toObservable(this.query).pipe(
      debounceTime(250),
      switchMap((q) =>
        this.rangoInvalido()
          ? of<EstadoListado>({ cargando: false, resultado: null, error: '"Desde" no puede ser posterior a "Hasta".' })
          : this.orders.list(q).pipe(
            map((resultado): EstadoListado => ({ cargando: false, resultado, error: null })),
            catchError((err) => of<EstadoListado>({ cargando: false, resultado: null, error: mensajeError(err) })),
            startWith<EstadoListado>({ cargando: true, resultado: null, error: null }),
          ),
      ),
    ),
    { initialValue: { cargando: true, resultado: null, error: null } as EstadoListado },
  );

  readonly pedidos = computed(() => this.estado().resultado?.data ?? []);
  readonly meta = computed(() => this.estado().resultado?.meta ?? null);
  readonly hayFiltros = computed(() => !!(this.desde() || this.hasta() || this.nroPedido()));

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });
  private readonly formatoFecha = new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  precio(valor: number): string {
    return this.formatoPrecio.format(valor);
  }

  fecha(iso: string | null): string {
    return iso ? this.formatoFecha.format(new Date(iso)) : '—';
  }

  onFiltro(campo: 'desde' | 'hasta' | 'nroPedido', event: Event): void {
    this[campo].set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  limpiarFiltros(): void {
    this.desde.set('');
    this.hasta.set('');
    this.nroPedido.set('');
    this.page.set(1);
  }

  irA(page: number): void {
    const total = this.meta()?.totalPages ?? 1;
    this.page.set(Math.min(Math.max(1, page), total));
  }

  abrir(p: OrderSummary): void {
    this.seleccionado.set(p.nroPedido);
  }

  cerrar(): void {
    this.seleccionado.set(null);
  }
}