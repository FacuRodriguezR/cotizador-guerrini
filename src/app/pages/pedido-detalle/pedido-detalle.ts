import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { OrderDetail } from '../../interface/api';
import { mensajeError } from '../../services/api-utils';
import { OrdersService } from '../../services/orders';

interface EstadoPedido {
  cargando: boolean;
  pedido: OrderDetail | null;
  error: string | null;
}

@Component({
  selector: 'app-pedido-detalle',
  imports: [RouterLink],
  templateUrl: './pedido-detalle.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PedidoDetalle {
  private readonly orders = inject(OrdersService);

  /** Viene de la ruta /pedidos/:nroPedido (withComponentInputBinding) */
  readonly nroPedido = input.required({ transform: numberAttribute });

  /** GET /api/orders/:nroPedido */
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
