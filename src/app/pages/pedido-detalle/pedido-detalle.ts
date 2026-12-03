import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { OrderDetail } from '../../interface/pedidos';
import { mensajeError } from '../../services/api-utils';
import { OrdersService } from '../../services/orders';

interface EstadoPedido {
  cargando: boolean;
  pedido: OrderDetail | null;
  error: string | null;
}

/** Popup con el detalle de un pedido (GET /api/orders/:nroPedido) */
@Component({
  selector: 'app-pedido-detalle',
  templateUrl: './pedido-detalle.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'cerrar.emit()',
  },
})
export class PedidoDetalle {
  private readonly orders = inject(OrdersService);

  readonly nroPedido = input.required<number>();
  readonly cerrar = output<void>();

  readonly estado = toSignal(
    toObservable(this.nroPedido).pipe(
      switchMap((nro) =>
        this.orders.get(nro).pipe(
          map((pedido): EstadoPedido => ({ cargando: false, pedido, error: null })),
          catchError((err) => of<EstadoPedido>({ cargando: false, pedido: null, error: mensajeError(err) })),
          startWith<EstadoPedido>({ cargando: true, pedido: null, error: null }),
        ),
      ),
    ),
    { initialValue: { cargando: true, pedido: null, error: null } as EstadoPedido },
  );

  readonly pedido = computed(() => this.estado().pedido);
  readonly unidades = computed(() => this.pedido()?.items.reduce((t, i) => t + i.cantidad, 0) ?? 0);

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });
  private readonly formatoFecha = new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  precio(valor: number): string {
    return this.formatoPrecio.format(valor);
  }

  fecha(iso: string | null): string {
    return iso ? this.formatoFecha.format(new Date(iso)) : '—';
  }
}